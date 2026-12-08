"""The labelled dataset and its loader (US-6.3 AC-1, AC-2, NFR-2, BR-03).

A dataset is a directory with a `manifest.json`:

    {
      "dataset_version": "2026.12-synthetic.1",
      "catalogue": {"path": "skill-catalogue.json", "sha256": "..."},
      "items": [
        {"id": "cv-001", "kind": "cv", "source": "synthetic", "consent": null,
         "anonymized": true,
         "files": {"text": {"path": "cv/cv-001.txt", "sha256": "..."},
                   "labels": {"path": "cv/cv-001.labels.json", "sha256": "..."}}}
      ]
    }

`kind` is `cv`, `jd`, `cv_jd_ranking`, `essay` or `question_review`; the roles under `files` are
those the evaluation of that kind reads (see extraction.py, matching.py, grader.py, questions.py).

The loader stops, before anything can reach an LLM, when
- a file's sha256 differs from the manifest: the file changed without `dataset_version` and the
  hashes moving together (AC-1);
- an item with source `real` lacks `consent: true` or `anonymized: true` (AC-2, NFR-2);
- an item marked `anonymized` still holds an email or a phone number, found by the CV Parser's own
  masking function (AC-2, BR-03).

Files of real CVs, even anonymized, stay out of git (NFR-2): point `--data` at a directory with
its own manifest. This repository commits only synthetic data, labels and manifests.
"""

import hashlib
import json
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.parsing.pii import mask_contacts

MANIFEST = "manifest.json"
Kind = Literal["cv", "jd", "cv_jd_ranking", "essay", "question_review"]


class DatasetError(Exception):
    """The dataset must not be used. The message names the item or file."""


class FileRef(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    path: str = Field(min_length=1)
    sha256: str = Field(pattern=r"^[0-9a-f]{64}$")


class Item(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    id: str = Field(min_length=1)
    kind: Kind
    source: Literal["real", "synthetic"]
    consent: bool | None = None
    """Required to be true for a real item: the student agreed to the use of their data."""
    anonymized: bool
    files: dict[str, FileRef] = Field(min_length=1)


class Manifest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    dataset_version: str = Field(min_length=1)
    catalogue: FileRef | None = None
    """The skill catalogue the extraction evaluation normalises names against."""
    items: list[Item]


def sha256_of(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


@dataclass(frozen=True)
class Dataset:
    root: Path
    manifest: Manifest
    contents: dict[str, bytes] = field(repr=False)
    """Verified bytes of every file, by path relative to the root."""

    @property
    def version(self) -> str:
        return self.manifest.dataset_version

    def of_kind(self, kind: Kind) -> list[Item]:
        return [item for item in self.manifest.items if item.kind == kind]

    def text(self, item: Item, role: str) -> str:
        return self.contents[self._path(item, role)].decode("utf-8")

    def json(self, item: Item, role: str) -> Any:
        return json.loads(self.text(item, role))

    def catalogue(self) -> list[dict[str, Any]]:
        if self.manifest.catalogue is None:
            return []
        return json.loads(self.contents[self.manifest.catalogue.path].decode("utf-8"))

    def _path(self, item: Item, role: str) -> str:
        try:
            return item.files[role].path
        except KeyError:
            raise DatasetError(f"item {item.id}: no file with role {role!r}") from None


def load_dataset(root: Path) -> Dataset:
    manifest_path = root / MANIFEST
    try:
        manifest = Manifest.model_validate_json(manifest_path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise DatasetError(f"no {MANIFEST} in {root}") from None
    except ValidationError as error:
        raise DatasetError(f"{manifest_path} is not a valid manifest: {error}") from error

    _check_ids(manifest)
    _check_consent(manifest)
    contents = _read_verified(root, manifest)
    _check_pii(manifest, contents)
    return Dataset(root=root, manifest=manifest, contents=contents)


def _check_ids(manifest: Manifest) -> None:
    seen: set[str] = set()
    for item in manifest.items:
        if item.id in seen:
            raise DatasetError(f"item {item.id}: listed more than once")
        seen.add(item.id)


def _check_consent(manifest: Manifest) -> None:
    for item in manifest.items:
        if item.source != "real":
            continue
        if item.consent is not True:
            raise DatasetError(f"item {item.id}: a real item needs consent: true (NFR-2)")
        if not item.anonymized:
            raise DatasetError(f"item {item.id}: a real item must be anonymized (NFR-2)")


def _files(manifest: Manifest) -> Iterator[tuple[str, FileRef]]:
    if manifest.catalogue is not None:
        yield "catalogue", manifest.catalogue
    for item in manifest.items:
        for role, ref in item.files.items():
            yield f"{item.id}/{role}", ref


def _read_verified(root: Path, manifest: Manifest) -> dict[str, bytes]:
    contents: dict[str, bytes] = {}
    changed: list[str] = []
    resolved_root = root.resolve()
    for label, ref in _files(manifest):
        path = (root / ref.path).resolve()
        if resolved_root not in path.parents:
            raise DatasetError(f"{label}: {ref.path} is outside the dataset directory")
        try:
            data = path.read_bytes()
        except FileNotFoundError:
            raise DatasetError(f"{label}: file {ref.path} is missing") from None
        if sha256_of(data) != ref.sha256:
            changed.append(ref.path)
        contents[ref.path] = data
    if changed:
        raise DatasetError(
            f"files changed while dataset_version stayed {manifest.dataset_version!r}: "
            f"{', '.join(sorted(set(changed)))}. Bump dataset_version and update the hashes "
            "(python -m evals.dataset <dir> --rehash), or restore the files."
        )
    return contents


def _check_pii(manifest: Manifest, contents: dict[str, bytes]) -> None:
    for item in manifest.items:
        if not item.anonymized:
            continue
        for role, ref in item.files.items():
            # Every file of an item is read as text into the prompts, whatever its suffix.
            try:
                text = contents[ref.path].decode("utf-8")
            except UnicodeDecodeError:
                raise DatasetError(
                    f"item {item.id}: {role} ({ref.path}) is not UTF-8 text, so its contacts "
                    "cannot be checked"
                ) from None
            found = mask_contacts(text).tokens
            if found:
                kinds = sorted({token.strip("[]").rsplit("_", 1)[0] for token in found})
                raise DatasetError(
                    f"item {item.id}: marked anonymized, but {role} ({ref.path}) still holds "
                    f"{', '.join(kinds)} (BR-03)"
                )


def rehash(root: Path, new_version: str) -> None:
    """Rewrites the hashes of `manifest.json` from the files on disk, under a new version. For the
    person who edited the data on purpose; the loader never does it."""
    manifest_path = root / MANIFEST
    raw = json.loads(manifest_path.read_text(encoding="utf-8"))
    raw["dataset_version"] = new_version
    refs = ([raw["catalogue"]] if raw.get("catalogue") else []) + [
        ref for item in raw["items"] for ref in item["files"].values()
    ]
    for ref in refs:
        ref["sha256"] = sha256_of((root / ref["path"]).read_bytes())
    manifest_path.write_text(
        json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Check a dataset, or rehash it under a new version"
    )
    parser.add_argument("directory", type=Path)
    parser.add_argument("--rehash", metavar="NEW_VERSION", help="rewrite the hashes")
    arguments = parser.parse_args()
    if arguments.rehash:
        rehash(arguments.directory, arguments.rehash)
    loaded = load_dataset(arguments.directory)
    print(f"{loaded.version}: {len(loaded.manifest.items)} items")

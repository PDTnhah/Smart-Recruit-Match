"""US-6.3 AC-1, AC-2: the loader stops on a changed file, a real item without consent, and PII."""

import json

import pytest
from evals_support import EVALS_DATA, pii_free_item, write_dataset

from evals.dataset import MANIFEST, DatasetError, load_dataset, rehash

CLEAN = "Sinh viên năm ba, thích backend."


def test_the_committed_sample_dataset_loads():
    dataset = load_dataset(EVALS_DATA)
    assert dataset.version == "sample-synthetic.2"
    assert {item.kind for item in dataset.manifest.items} == {
        "cv",
        "jd",
        "cv_jd_ranking",
        "essay",
        "question_review",
    }


def test_gd2_valid_dataset_is_read(tmp_path):
    root = write_dataset(tmp_path, [pii_free_item()], {"cv-1.txt": CLEAN})
    dataset = load_dataset(root)
    assert dataset.text(dataset.of_kind("cv")[0], "text") == CLEAN


def test_hash_mismatch_without_version_bump_stops_loader(tmp_path):
    root = write_dataset(
        tmp_path,
        [pii_free_item("cv-1"), pii_free_item("cv-2")],
        {
            "cv-1.txt": CLEAN,
            "cv-2.txt": CLEAN + " v2",
        },
    )
    (root / "cv-2.txt").write_text("Nội dung đã bị sửa sau khi tính hash.", encoding="utf-8")
    with pytest.raises(DatasetError, match=r"cv-2\.txt") as error:
        load_dataset(root)
    assert "cv-1.txt" not in str(error.value)
    assert "dataset_version" in str(error.value)


def test_hash_matches_again_after_rehash_under_a_new_version(tmp_path):
    root = write_dataset(tmp_path, [pii_free_item()], {"cv-1.txt": CLEAN})
    (root / "cv-1.txt").write_text("Bản sửa có chủ đích.", encoding="utf-8")
    rehash(root, "test.2")
    assert load_dataset(root).version == "test.2"


def test_nfr2_real_cv_without_consent_is_rejected(tmp_path):
    root = write_dataset(
        tmp_path, [pii_free_item("cv-real", source="real")], {"cv-real.txt": CLEAN}
    )
    with pytest.raises(DatasetError, match="cv-real.*consent"):
        load_dataset(root)


def test_nfr2_real_cv_not_anonymized_is_rejected(tmp_path):
    root = write_dataset(
        tmp_path,
        [pii_free_item("cv-real", source="real", consent=True, anonymized=False)],
        {"cv-real.txt": CLEAN},
    )
    with pytest.raises(DatasetError, match="cv-real.*anonymized"):
        load_dataset(root)


def test_nfr2_real_cv_with_consent_and_anonymized_is_read(tmp_path):
    root = write_dataset(
        tmp_path,
        [pii_free_item("cv-real", source="real", consent=True)],
        {"cv-real.txt": CLEAN},
    )
    assert [item.id for item in load_dataset(root).of_kind("cv")] == ["cv-real"]


@pytest.mark.parametrize(
    ("name", "text", "kind"),
    [
        ("cv-9.txt", "Liên hệ: an.nguyen@example.com", "EMAIL"),
        ("cv-9.txt", "Điện thoại: 0912 345 678", "PHONE"),
        ("cv-9.TXT", "Điện thoại: 0912 345 678", "PHONE"),  # read as text whatever its suffix
    ],
)
def test_br03_anonymized_item_with_contact_is_rejected(tmp_path, name, text, kind):
    item = pii_free_item("cv-9", files={"text": name})
    root = write_dataset(tmp_path, [item], {name: f"{CLEAN}\n{text}"})
    with pytest.raises(DatasetError, match=rf"cv-9.*{kind}"):
        load_dataset(root)


def test_br03_pii_in_a_labels_file_is_found_too(tmp_path):
    item = pii_free_item("cv-9", files={"text": "cv-9.txt", "labels": "cv-9.labels.json"})
    root = write_dataset(
        tmp_path,
        [item],
        {"cv-9.txt": CLEAN, "cv-9.labels.json": json.dumps({"email": "a.b@example.com"})},
    )
    with pytest.raises(DatasetError, match="labels"):
        load_dataset(root)


def test_a_file_outside_the_directory_is_refused(tmp_path):
    root = tmp_path / "data"
    root.mkdir()
    (tmp_path / "secret.txt").write_text(CLEAN, encoding="utf-8")
    write_dataset(root, [pii_free_item()], {"cv-1.txt": CLEAN})
    manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
    manifest["items"][0]["files"]["text"]["path"] = "../secret.txt"
    (root / MANIFEST).write_text(json.dumps(manifest), encoding="utf-8")
    with pytest.raises(DatasetError, match="outside"):
        load_dataset(root)


def test_a_duplicate_id_is_refused(tmp_path):
    root = write_dataset(
        tmp_path,
        [pii_free_item("cv-1"), pii_free_item("cv-1", files={"text": "other.txt"})],
        {"cv-1.txt": CLEAN, "other.txt": CLEAN},
    )
    with pytest.raises(DatasetError, match="more than once"):
        load_dataset(root)

"""Extraction quality of the CV Parser and the JD Analyzer (US-6.3 AC-3, FR-35).

Each CV or JD of the dataset goes through the agent's own class, the one the worker builds, with
the file replaced by the text in the dataset and the database by in-memory parts (support.py). The
agent's output is compared with the labels field by field.

Counting rules (printed in the report)
- List fields (skills, languages, ...): both sides are sets of normalised values. Skills are named
  as the catalogue names them (`canonical_name`, else the name as written) and compared by
  `skill_match_key`, so "ReactJS" and "React" are one skill; other texts by `normalise`.
  TP = in both, FP = only predicted, FN = only labelled.
- Single fields (gpa, min_gpa, ...): equal after normalisation is one TP; two different values are
  one FP and one FN; labelled but missing is one FN; predicted but not labelled is one FP; neither
  side has it: nothing is counted.
- A case the agent gave no answer for (refusal, invalid output) counts every labelled value as FN.
"""

import re
from collections import defaultdict
from collections.abc import Callable, Iterable, Mapping, Sequence
from typing import Any

from app.agents.cv_parser import CvParser
from app.agents.jd_analyzer import JdAnalyzer, JdSource
from app.contracts.cv_parse_job import CvParseJob
from app.contracts.jd_analyze_job import JdAnalyzeJob
from app.embedding import SkillNormalizer, skill_match_key
from app.llm.client import LLMClient
from app.prompts.registry import PromptRegistry
from app.storage import CV_FILES_BUCKET

from .common import Failures, normalise
from .dataset import Dataset
from .metrics import Counts, micro_macro, prf1, set_counts
from .support import SYNTHETIC_JOB, MemoryFiles, NoProfileEmbeddings, plain_text

COUNTING_RULES = [
    "List fields are sets of normalised values; skills are compared by skill_match_key of their "
    "catalogue name. TP: in both. FP: only predicted. FN: only labelled.",
    "Single fields: equal = 1 TP; different = 1 FP + 1 FN; labelled only = 1 FN; predicted only "
    "= 1 FP; neither = not counted. Numbers compare by value (3 = 3.0); no space around '/'.",
    "A case without an answer (refusal, invalid output) counts all its labelled values as FN.",
    "P, R, F1: a ratio with a zero denominator is 1 when the other side is empty too, else 0.",
]

CV_LIST_FIELDS = ("skills", "languages", "certificates", "institutions", "majors")
CV_SINGLE_FIELDS = ("gpa",)
JD_LIST_FIELDS = (
    "must_have",
    "nice_to_have",
    "majors",
    "required_languages",
    "preferred_languages",
)
JD_SINGLE_FIELDS = ("min_gpa", "min_study_year", "position_group")
SKILL_FIELDS = frozenset({"skills", "must_have", "nice_to_have"})

FieldValues = Mapping[str, Any]


class Tally:
    """Counts per field over all cases."""

    def __init__(self) -> None:
        self.by_field: dict[str, Counts] = defaultdict(Counts)

    def add_list(self, name: str, predicted: Iterable[str], gold: Iterable[str]) -> None:
        self.by_field[name] += set_counts(predicted, gold)

    def add_single(self, name: str, predicted: str | None, gold: str | None) -> None:
        if predicted is None and gold is None:
            self.by_field.setdefault(name, Counts())
            return
        if predicted is None:
            counts = Counts(fn=1)
        elif gold is None:
            counts = Counts(fp=1)
        elif predicted == gold:
            counts = Counts(tp=1)
        else:
            counts = Counts(fp=1, fn=1)
        self.by_field[name] += counts

    def report(self) -> dict[str, Any]:
        fields = {
            name: {
                **(
                    vars(prf1(counts))
                    if counts != Counts()
                    else {"precision": None, "recall": None, "f1": None}  # never labelled
                ),
                **vars(counts),
            }
            for name, counts in sorted(self.by_field.items())
        }
        averages = micro_macro(self.by_field)
        return {
            "fields": fields,
            "micro": vars(averages["micro"]) if averages["micro"] else None,
            "macro": vars(averages["macro"]) if averages["macro"] else None,
        }


async def _skill_keys(skills: SkillNormalizer, names: Sequence[str]) -> set[str]:
    mappings = await skills.normalize(list(names))
    return {skill_match_key(m.canonical_name or m.name) for m in mappings}


def _texts(values: Iterable[str]) -> set[str]:
    return {normalise(value) for value in values}


def single_value(value: Any) -> str | None:
    """How a single field compares: a number by its value (3 = 3.0), a text normalised with no
    space around '/' ("3.2 / 4" = "3.2/4")."""
    if value is None:
        return None
    if isinstance(value, int | float) and not isinstance(value, bool):
        return repr(float(value))
    text = re.sub(r"\s*/\s*", "/", normalise(str(value)))
    try:
        return repr(float(text))
    except ValueError:
        return text


def _score(
    tally: Tally, name: str, predicted: FieldValues, gold: FieldValues, singles: Sequence[str]
):
    if name in singles:
        tally.add_single(name, predicted.get(name), gold.get(name))
    else:
        tally.add_list(name, predicted.get(name, ()), gold.get(name, ()))


async def _labelled(
    skills: SkillNormalizer, gold: FieldValues, lists: Sequence[str], singles: Sequence[str]
) -> dict[str, Any]:
    values: dict[str, Any] = {}
    for name in lists:
        names = gold.get(name, [])
        values[name] = await _skill_keys(skills, names) if name in SKILL_FIELDS else _texts(names)
    for name in singles:
        values[name] = single_value(gold.get(name))
    return values


async def evaluate_cv_parser(
    dataset: Dataset, *, llm: LLMClient, prompts: PromptRegistry, skills: SkillNormalizer
) -> dict[str, Any]:
    items = dataset.of_kind("cv")
    files = MemoryFiles(
        {(CV_FILES_BUCKET, item.id): dataset.text(item, "text").encode() for item in items}
    )
    parser = CvParser(
        files=files,
        llm=llm,
        prompts=prompts,
        skills=skills,
        embeddings=NoProfileEmbeddings(),
        extract=plain_text,
    )
    tally, failures = Tally(), Failures()
    for number, item in enumerate(items, start=1):
        job = CvParseJob(job_id=SYNTHETIC_JOB, cv_id=number, cv_version=1, file_key=item.id)
        gold = await _labelled(
            skills, dataset.json(item, "labels"), CV_LIST_FIELDS, CV_SINGLE_FIELDS
        )
        output = await failures.guard(item.id, parser(job))
        predicted = (
            await _cv_fields(skills, output.profile.model_dump(mode="json")) if output else {}
        )
        for name in (*CV_LIST_FIELDS, *CV_SINGLE_FIELDS):
            _score(tally, name, predicted, gold, CV_SINGLE_FIELDS)
    return {
        "agent": "cv_parser",
        "cases": len(items),
        **tally.report(),
        "failures": failures.as_json(),
        "counting_rules": COUNTING_RULES,
    }


async def _cv_fields(skills: SkillNormalizer, profile: Mapping[str, Any]) -> dict[str, Any]:
    education = profile["education"]
    gpas = [school["gpa"] for school in education if school["gpa"]]
    return {
        "skills": await _skill_keys(
            skills, [skill["canonical_name"] or skill["name"] for skill in profile["skills"]]
        ),
        "languages": _texts(language["language"] for language in profile["languages"]),
        "certificates": _texts(certificate["name"] for certificate in profile["certificates"]),
        "institutions": _texts(school["institution"] for school in education),
        "majors": _texts(school["major"] for school in education if school["major"]),
        "gpa": single_value(gpas[0]) if gpas else None,
    }


class MemoryJdSources:
    def __init__(self, sources: Mapping[tuple[int, int], JdSource]) -> None:
        self._sources = dict(sources)

    async def fetch(self, jd_id: int, version: int) -> JdSource | None:
        return self._sources.get((jd_id, version))


async def evaluate_jd_analyzer(
    dataset: Dataset, *, llm: LLMClient, prompts: PromptRegistry, skills: SkillNormalizer
) -> dict[str, Any]:
    items = dataset.of_kind("jd")
    sources = {}
    for number, item in enumerate(items, start=1):
        document = dataset.json(item, "source")
        sources[(number, 1)] = JdSource(number, 1, document["title"], document["description"], None)
    analyzer = JdAnalyzer(
        sources=MemoryJdSources(sources),
        files=MemoryFiles({}),
        llm=llm,
        prompts=prompts,
        skills=skills,
        extract=plain_text,
    )
    tally, failures = Tally(), Failures()
    for number, item in enumerate(items, start=1):
        job = JdAnalyzeJob(job_id=SYNTHETIC_JOB, jd_id=number, jd_version=1)
        gold = await _labelled(
            skills, dataset.json(item, "labels"), JD_LIST_FIELDS, JD_SINGLE_FIELDS
        )
        output = await failures.guard(item.id, analyzer(job))
        predicted = (
            await _jd_fields(
                skills, output.requirements.model_dump(mode="json"), output.position_group.value
            )
            if output
            else {}
        )
        for name in (*JD_LIST_FIELDS, *JD_SINGLE_FIELDS):
            _score(tally, name, predicted, gold, JD_SINGLE_FIELDS)
    return {
        "agent": "jd_analyzer",
        "cases": len(items),
        **tally.report(),
        "failures": failures.as_json(),
        "counting_rules": COUNTING_RULES,
    }


async def _jd_fields(
    skills: SkillNormalizer, requirements: Mapping[str, Any], position_group: str
) -> dict[str, Any]:
    conditions = requirements["hard_conditions"]
    return {
        "must_have": await _skill_keys(skills, [s["skill"] for s in requirements["must_have"]]),
        "nice_to_have": await _skill_keys(
            skills, [s["skill"] for s in requirements["nice_to_have"]]
        ),
        "majors": _texts(conditions["majors"]),
        "required_languages": _texts(conditions["required_languages"]),
        "preferred_languages": _texts(requirements["preferred_languages"]),
        "min_gpa": single_value(conditions["min_gpa"]),
        "min_study_year": single_value(conditions["min_study_year"]),
        "position_group": single_value(position_group),
    }


EXTRACTION_EVALS: Mapping[str, Callable[..., Any]] = {
    "cv_parser": evaluate_cv_parser,
    "jd_analyzer": evaluate_jd_analyzer,
}

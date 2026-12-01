"""Stand-ins for the evaluation tests: a scripted LLM, a fake TypeScript bridge, small datasets."""

import json
import re
from collections.abc import Callable, Mapping, Sequence
from pathlib import Path
from typing import Any
from uuid import uuid4

from app.consumers.errors import NeedsHumanReview
from app.llm.types import LLMResult, RenderedPrompt, Usage
from evals.dataset import MANIFEST, sha256_of

EVALS_DATA = Path(__file__).resolve().parents[2] / "evals" / "data"
MODEL = "scripted-model"

Reply = Mapping[str, Any] | Exception


class ScriptedLLM:
    """The LLMClient of an evaluation test: `reply` maps a rendered prompt to the JSON the model
    would return, or to the exception LLMClient would raise (a refusal, say)."""

    def __init__(self, reply: Callable[[RenderedPrompt], Reply]) -> None:
        self._reply = reply
        self.prompts: list[RenderedPrompt] = []

    async def generate(self, *, prompt, output_model, effort, job_id, **_: Any):
        self.prompts.append(prompt)
        value = self._reply(prompt)
        if isinstance(value, Exception):
            raise value
        return LLMResult(
            data=output_model.model_validate(value),
            model=MODEL,
            prompt_version=prompt.prompt_version,
            call_id=uuid4(),
            usage=Usage(input_tokens=100, output_tokens=50),
        )


class FakeBridge:
    """Stands in for the TypeScript functions: every pair is eligible and a JD skill is MET
    (EXACT) when the profile names it, else NOT_MET; S_cv grows with the project score and the
    skills MET; an answer goes to a human when its passes differ by over 15% of the points."""

    def judge_pairs(
        self, catalogue: Sequence[Mapping[str, Any]], calls: Sequence[Mapping[str, Any]]
    ) -> list[dict[str, Any]]:
        return [
            {"eligible": True, "criteria": fake_criteria(call), "skillFitX100": 0} for call in calls
        ]

    def rules_version(self) -> str:
        return "fake-rules/v1"

    def pair_scv(self, calls: Sequence[Mapping[str, Any]]) -> list[int]:
        return [
            1000 * call["pair"]["assessment"]["project_relevance"]["score_0_4"]
            + 100
            * sum(
                verdict["verdict"] == "MET"
                for name in ("must_have", "nice_to_have")
                for verdict in call["pair"]["criteria"][name]
            )
            for call in calls
        ]

    def needs_human(self, calls: Sequence[Mapping[str, Any]]) -> list[list[str]]:
        reasons = []
        for call in calls:
            passes = call["passes"]
            found = []
            if any(p["kind"] == "FAILED" for p in passes):
                found.append("AI_FAILED")
            else:
                first, second = (p["points"] for p in passes)
                if abs(first - second) * 100 > 15 * call["maxPoints"]:
                    found.append("RUNS_DIVERGE")
            reasons.append(found)
        return reasons


def skill_verdict(skill: str, verdict: str, kind: str, via: str | None = None) -> dict[str, Any]:
    """One code verdict as MatchSkillVerdict holds it."""
    return {
        "skill": skill,
        "level_required": "BASIC",
        "verdict": verdict,
        "evidence": None if verdict == "NOT_MET" else skill,
        "match_kind": kind,
        "tier": 0 if kind == "NONE" else 2,
        "via": via,
        "sources": [],
    }


def fake_criteria(call: Mapping[str, Any]) -> dict[str, Any]:
    names = {skill["canonical_name"] or skill["name"] for skill in call["profile"]["skills"]}

    def judge(group: str) -> list[dict[str, Any]]:
        return [
            skill_verdict(r["skill"], "MET", "EXACT")
            if r["skill"] in names
            else skill_verdict(r["skill"], "NOT_MET", "NONE")
            for r in call["jd"]["requirements"][group]
        ]

    return {
        "must_have": judge("must_have"),
        "nice_to_have": judge("nice_to_have"),
        "education": {"major_match": "EXACT", "major_unrecognized": False},
        "language": {"verdict": "MET", "evidence": "Tiếng Anh"},
        "zones": [],
        "gaps": [],
    }


def write_dataset(
    root: Path,
    items: Sequence[Mapping[str, Any]],
    files: Mapping[str, str | bytes],
    *,
    version: str = "test.1",
) -> Path:
    """A dataset directory. `files` are written as given and hashed into the manifest; an item's
    `files` map a role to a path in `files`."""
    for path, content in files.items():
        target = root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content if isinstance(content, bytes) else content.encode("utf-8"))
    manifest = {
        "dataset_version": version,
        "items": [
            {
                "consent": None,
                "anonymized": True,
                "source": "synthetic",
                **item,
                "files": {
                    role: {"path": path, "sha256": sha256_of((root / path).read_bytes())}
                    for role, path in item["files"].items()
                },
            }
            for item in items
        ],
    }
    (root / MANIFEST).write_text(json.dumps(manifest), encoding="utf-8")
    return root


def pii_free_item(item_id: str = "cv-1", **fields: Any) -> dict[str, Any]:
    return {"id": item_id, "kind": "cv", "files": {"text": f"{item_id}.txt"}, **fields}


def cv_reply(
    skills: Sequence[str],
    *,
    gpa: str | None,
    institution: str,
    major: str,
    languages: Sequence[str] = ("Tiếng Anh",),
    certificates: Sequence[str] = (),
) -> dict[str, Any]:
    return {
        "personal": {
            "full_name": None,
            "emails": [],
            "phones": [],
            "links": [],
            "address": None,
            "date_of_birth": None,
            "gender": None,
            "hometown": None,
            "religion": None,
            "marital_status": None,
            "has_photo": False,
        },
        "profile": {
            "summary": None,
            "education": [
                {
                    "institution": institution,
                    "degree": None,
                    "major": major,
                    "start": None,
                    "end": None,
                    "gpa": gpa,
                }
            ],
            "skills": [{"name": skill} for skill in skills],
            "projects": [],
            "experience": [],
            "languages": [{"language": language, "level": None} for language in languages],
            "certificates": [{"name": name, "issuer": None, "year": None} for name in certificates],
        },
    }


def jd_reply(
    must: Sequence[str],
    nice: Sequence[str],
    *,
    group: str,
    majors: Sequence[str] = (),
    languages: Sequence[str] = (),
    min_gpa: float | None = None,
    min_year: int | None = None,
) -> dict[str, Any]:
    def skill(name: str) -> dict[str, Any]:
        return {"skill": name, "level": "BASIC", "weight": 1}

    return {
        "requirements": {
            "must_have": [skill(name) for name in must],
            "nice_to_have": [skill(name) for name in nice],
            "hard_conditions": {
                "majors": list(majors),
                "min_study_year": min_year,
                "min_gpa": min_gpa,
                "required_languages": list(languages),
            },
            "preferred_languages": [],
        },
        "position_group": group,
    }


def assessment_reply(score: int, quotes: Sequence[str] = ()) -> dict[str, Any]:
    return {
        "project_relevance": {
            "score_0_4": score,
            "reason": "Có dự án liên quan.",
            "evidence": list(quotes),
        },
        "strengths": [],
        "suggestions": [],
        "summary": "Hồ sơ phù hợp ở mức tương ứng.",
    }


def grading_reply(points: Sequence[int], *, confidence: str = "HIGH") -> dict[str, Any]:
    return {
        "criteria": [
            {"index": index, "points": value, "reason": "Có đối chiếu với tiêu chí."}
            for index, value in enumerate(points)
        ],
        "confidence": confidence,
        "flags": [],
    }


def pass_of(prompt: RenderedPrompt) -> int:
    match = re.search(r"Grading pass: (\d)", prompt.user)
    assert match, prompt.user
    return int(match.group(1))


# Answers of the scripted model to the sample dataset (evals/data), one function per agent.


def cv_script(prompt: RenderedPrompt) -> Reply:
    if "Mẫu A" in prompt.user:
        return cv_reply(
            # Aliases of the catalogue: SpringBoot and Postgres name the catalogue's skills.
            ["Java", "SpringBoot", "Postgres", "Docker"],
            gpa="3.2/4",
            institution="Trường Đại học Mẫu A",
            major="Công nghệ thông tin",
            certificates=["Oracle Java Foundations"],
        )
    # CV 2: ReactJS and TS are aliases, Python is missed, Docker is invented, the GPA is missed.
    return cv_reply(
        ["ReactJS", "TS", "Docker"],
        gpa=None,
        institution="Trường Đại học Mẫu B",
        major="Hệ thống thông tin",
    )


def jd_script(prompt: RenderedPrompt) -> Reply:
    if "backend" in prompt.user.lower():
        return jd_reply(
            ["Java", "Spring Boot"],
            ["Docker", "Postgres"],
            group="BACKEND",
            majors=["Công nghệ thông tin", "Hệ thống thông tin"],
            languages=["Tiếng Anh"],
            min_gpa=2.5,
        )
    # JD 2: the right skills, the study year missed, and the wrong position group.
    return jd_reply(["React", "TypeScript"], ["Python"], group="BACKEND")


TRUE_QUOTE = "Xây dựng REST API bằng Spring Boot cho 200 người dùng thử nghiệm"
FABRICATED_QUOTE = "Dẫn dắt nhóm 12 người xây hệ thống thanh toán ngân hàng"


def match_script(prompt: RenderedPrompt) -> Reply:
    # The prompt names the candidate by what its masked profile holds.
    if "Quản lý thư viện" in prompt.user:
        return assessment_reply(4, [TRUE_QUOTE, FABRICATED_QUOTE])
    if "console quản lý sinh viên" in prompt.user:
        return assessment_reply(2, ["Viết ứng dụng console quản lý sinh viên bằng Java."])
    return assessment_reply(0)


# Points per criterion (rubric of 3 + 2 + 3 = 8) for each answer and pass; None is a refusal.
GRADER_POINTS: dict[str, dict[int, list[int] | None]] = {
    "Khóa chính định danh duy nhất": {1: [3, 2, 3], 2: [3, 2, 2]},  # 8, 7  → human 8
    "Khóa chính là cột không trùng nhau": {1: [1, 0, 1], 2: [2, 1, 2]},  # 2, 5 → human 3
    "Em không nhớ rõ": {1: None, 2: [0, 0, 0]},  # pass 1 refused → human 0
    "Khóa chính không trùng và không rỗng": {1: [3, 1, 3], 2: [3, 1, 3]},  # 7, 7 → human 7
}


def grader_script(prompt: RenderedPrompt) -> Reply:
    for marker, by_pass in GRADER_POINTS.items():
        if marker in prompt.user:
            points = by_pass[pass_of(prompt)]
            if points is None:
                return NeedsHumanReview("refused", code="LLM_REFUSED")
            return grading_reply(points)
    raise AssertionError(f"no scripted answer for {prompt.user}")


def agent_script(prompt: RenderedPrompt) -> Reply:
    """One script for the whole sample dataset, by the agent the prompt is for."""
    scripts = {
        "cv_parser": cv_script,
        "jd_analyzer": jd_script,
        "matching": match_script,
        "grader": grader_script,
    }
    return scripts[prompt.agent](prompt)

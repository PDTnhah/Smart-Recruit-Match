"""Agreement of the Grader with human graders on essay answers (US-6.3 AC-7, AC-12).

An `essay` item holds one question and the answers already graded by a person, in its `answers`
file:

    {"question": {"stem": "…", "rubric": [{"criterion": "…", "max_points": 3}, …],
                  "sample_answer": "…" | null},
     "answers": [{"id": "a-01", "text": "…", "human_points": 6}, …]}

Each answer is graded twice, as the worker does: EssayGrader builds the two requests (the prompt
of each pass), the LLMClient answers them, and the rubric check of the worker (`rubric_problem`)
accepts or fails the pass. Whether the answer goes to a human grader is decided by the TypeScript
rule of US-4.4 (`decideNeedsHuman`) through the bridge, not by a copy of it (AD-2). Only the text
of the answer reaches the prompt: the answers carry no student (BR-03, AC-12).

Metrics, per question and over all questions
- MAE: |AI points − human points|, AI points being the mean of the two passes. Also as a share of
  the question's points, which makes questions of different scales comparable.
- Weighted kappa (quadratic) over the points 0 … max_points, AI points rounded half up. The
  overall kappa is the mean of the per-question kappas that exist.
- Pass gap: mean |pass 1 − pass 2|, the spread between two independent runs of the Grader.
- Handoff rate: answers the rule sends to a human grader, with the reasons counted.
An answer with no usable pass is a handoff (AI_FAILED) and out of MAE and kappa.
"""

import math
from collections import Counter
from collections.abc import Mapping, Sequence
from typing import Any

from app.agents.grader import EssayGrader
from app.agents.grader.agent import (
    AGENT,
    PASSES,
    CheckedGradingResult,
    parse_rubric,
    rubric_problem,
)
from app.agents.grader.source import AnswerRow, ref_of
from app.llm.client import LLMClient
from app.llm.effort import EFFORT_BY_AGENT
from app.prompts.registry import PromptRegistry

from .common import CaseFailure, Failures
from .dataset import Dataset, DatasetError
from .domain_bridge import DomainBridge
from .metrics import mean, mean_absolute_error, weighted_kappa
from .support import SYNTHETIC_JOB

OUT_OF_RANGE = "GRADING_OUT_OF_RANGE"


def round_half_up(value: float) -> int:
    return math.floor(value + 0.5)


def check_essay_items(dataset: Dataset) -> None:
    """Before any call: each question has a stem and a rubric, and each answer a text and human
    points within the rubric. The backend never sends a blank answer to the Grader, so a blank
    one in the dataset is an error, not a case to grade."""
    for item in dataset.of_kind("essay"):
        data = dataset.json(item, "answers")
        question = data["question"]
        rubric = parse_rubric(question["rubric"])
        if rubric is None or not (question.get("stem") or "").strip():
            raise DatasetError(f"item {item.id}: the question needs a stem and a rubric")
        max_points = sum(criterion.max_points for criterion in rubric)
        for answer in data["answers"]:
            points = answer.get("human_points")
            if not (answer.get("text") or "").strip():
                raise DatasetError(f"item {item.id}, answer {answer['id']}: the text is blank")
            if type(points) is not int or not 0 <= points <= max_points:
                raise DatasetError(
                    f"item {item.id}, answer {answer['id']}: human points {points} "
                    f"are not 0–{max_points}"
                )


async def evaluate_grader(
    dataset: Dataset, *, llm: LLMClient, prompts: PromptRegistry, bridge: DomainBridge
) -> dict[str, Any]:
    check_essay_items(dataset)
    grader = EssayGrader(sources=None, prompts=prompts, batches=None)  # type: ignore[arg-type]
    prompt_version = prompts.active_version(AGENT)
    failures = Failures()
    questions = []
    handoff_reasons: Counter[str] = Counter()

    for number, item in enumerate(dataset.of_kind("essay"), start=1):
        data = dataset.json(item, "answers")
        question = data["question"]
        rubric = parse_rubric(question["rubric"])
        assert rubric is not None  # check_essay_items
        max_points = sum(criterion.max_points for criterion in rubric)
        rows = [
            AnswerRow(
                index,
                number,
                question["stem"],
                question["rubric"],
                question.get("sample_answer"),
                answer["text"],
            )
            for index, answer in enumerate(data["answers"], start=1)
        ]
        requests, _ = grader.requests(rows, prompt_version)
        by_key = {request.key: request.prompt for request in requests}

        passes: dict[int, dict[int, int | None]] = {row.session_id: {} for row in rows}
        details: dict[int, dict[int, Any]] = {row.session_id: {} for row in rows}
        for request in requests:
            ref = ref_of(request.key)
            session_id, pass_no = ref.session_id, ref.pass_no
            result = await failures.guard(
                f"{item.id}/{data['answers'][session_id - 1]['id']}/p{pass_no}",
                llm.generate(
                    prompt=by_key[request.key],
                    output_model=CheckedGradingResult,
                    effort=EFFORT_BY_AGENT[AGENT],
                    job_id=SYNTHETIC_JOB,
                ),
            )
            points, grading = None, None
            if result is not None:
                grading = result.data
                if rubric_problem(grading, rubric) is None:
                    points = sum(criterion.points for criterion in grading.criteria)
                else:
                    failures.items.append(_out_of_range(item.id, data, session_id, pass_no))
            passes[session_id][pass_no] = points
            details[session_id][pass_no] = grading

        calls = [
            {
                "maxPoints": max_points,
                "passes": [
                    _pass(details[row.session_id][p], passes[row.session_id][p]) for p in PASSES
                ],
            }
            for row in rows
        ]
        reasons = bridge.needs_human(calls)
        questions.append(
            _judge_question(item.id, data, max_points, passes, reasons, handoff_reasons)
        )

    return {
        "agent": AGENT,
        "questions": len(questions),
        "answers": sum(q["answers"] for q in questions),
        "overall": _overall(questions),
        "handoff_reasons": dict(sorted(handoff_reasons.items())),
        "per_question": questions,
        "failures": failures.as_json(),
        "counting_rules": [
            "AI points = mean of the two passes; kappa uses it rounded half up.",
            "Kappa: quadratic weights over 0 … max_points of the question; overall = mean of the "
            "questions' kappas that exist.",
            "Handoff: the TypeScript rule decideNeedsHuman of US-4.4 on the two passes, without "
            "NEAR_THRESHOLD, which depends on the whole session.",
            "An answer without a usable pass is a handoff (AI_FAILED) and out of MAE and kappa.",
        ],
    }


def _out_of_range(
    item_id: str, data: Mapping[str, Any], session_id: int, pass_no: int
) -> CaseFailure:
    answer_id = data["answers"][session_id - 1]["id"]
    return CaseFailure(f"{item_id}/{answer_id}/p{pass_no}", OUT_OF_RANGE, False)


def _pass(grading: Any, points: int | None) -> dict[str, Any]:
    if grading is None or points is None:
        return {"kind": "FAILED"}
    return {
        "kind": "GRADED",
        "points": points,
        "confidence": grading.confidence.value,
        "flags": [flag.value for flag in grading.flags],
    }


def _judge_question(
    item_id: str,
    data: Mapping[str, Any],
    max_points: int,
    passes: Mapping[int, Mapping[int, int | None]],
    reasons: Sequence[Sequence[str]],
    handoff_reasons: Counter[str],
) -> dict[str, Any]:
    ai_points: list[float] = []
    human_points: list[int] = []
    gaps: list[float] = []
    handoffs = 0
    for index, answer in enumerate(data["answers"], start=1):
        graded = [p for p in passes[index].values() if p is not None]
        if reasons[index - 1]:
            handoffs += 1
            handoff_reasons.update(reasons[index - 1])
        if len(graded) == len(PASSES):
            gaps.append(abs(graded[0] - graded[1]))
        if graded:
            ai_points.append(sum(graded) / len(graded))
            human_points.append(answer["human_points"])
    rounded = [round_half_up(p) for p in ai_points]
    count = len(data["answers"])
    return {
        "id": item_id,
        "max_points": max_points,
        "answers": count,
        "compared": len(ai_points),
        "mae": mean_absolute_error(ai_points, human_points),
        "mae_share": _share(mean_absolute_error(ai_points, human_points), max_points),
        "weighted_kappa": weighted_kappa(rounded, human_points, max_points + 1),
        "two_pass": len(gaps),
        "pass_gap": mean(gaps),
        "pass_gap_share": _share(mean(gaps), max_points),
        "handoffs": handoffs,
        "handoff_rate": handoffs / count if count else None,
    }


def _share(value: float | None, max_points: int) -> float | None:
    return None if value is None else value / max_points


def _overall(questions: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    answers = sum(q["answers"] for q in questions)
    compared = sum(q["compared"] for q in questions)

    def weighted(name: str, by: str) -> float | None:
        """`name` over all questions, each weighing as many answers as it was measured on."""
        total = sum(q[by] * q[name] for q in questions if q[name] is not None)
        count = sum(q[by] for q in questions if q[name] is not None)
        return total / count if count else None

    return {
        "compared": compared,
        "mae_share": weighted("mae_share", "compared"),
        "weighted_kappa": mean(
            q["weighted_kappa"] for q in questions if q["weighted_kappa"] is not None
        ),
        "pass_gap_share": weighted("pass_gap_share", "two_pass"),
        "handoff_rate": sum(q["handoffs"] for q in questions) / answers if answers else None,
    }

"""Quality of the locked question bank (US-6.3 AC-6, FR-35, PRD › Chỉ số đánh giá hệ thống).

A `question_review` item holds a sample of questions with what the experts and the trial takers
said, in its `review` file:

    {"questions": [{"id": "q-01", "type": "MCQ" | "ESSAY", "difficulty": "EASY" | "MEDIUM" | "HARD",
                    "validator_verdict": "VALIDATED" | "REJECTED", "expert_valid": true,
                    "responses": [{"student": "s-01", "total": 71.5, "score": 1.0}, …]}]}

`validator_verdict` is the conclusion the Validator stored with the question (US-4.2); `score` is
the share of the question's points a trial taker got (1 or 0 for a multiple-choice question), and
`total` their whole test. No LLM runs here: the Validator's verdicts are data of the bank.

Metrics
- valid rate: share of the questions the expert found valid.
- agreement: share where the Validator and the expert agree on valid / not valid, and Cohen's
  kappa of the two.
- actual difficulty: mean `score` of the responses to the questions of each assigned level.
- discrimination: for each multiple-choice question, the share correct among the top 27% by
  `total` minus that among the bottom 27%; reported per question and as a mean.
"""

from collections import defaultdict
from collections.abc import Mapping, Sequence
from typing import Any

from .dataset import Dataset
from .metrics import accuracy, discrimination_index, mean, weighted_kappa

PASSED = "VALIDATED"


def evaluate_questions(dataset: Dataset) -> dict[str, Any]:
    questions = [
        {**question, "sample": item.id}
        for item in dataset.of_kind("question_review")
        for question in dataset.json(item, "review")["questions"]
    ]
    expert = [bool(question["expert_valid"]) for question in questions]
    validator = [question["validator_verdict"] == PASSED for question in questions]
    scores_by_level: dict[str, list[float]] = defaultdict(list)
    discrimination = {}
    for question in questions:
        scores = [response["score"] for response in question["responses"]]
        scores_by_level[question["difficulty"]] += scores
        if question["type"] == "MCQ":
            index = discrimination_index(
                [
                    (response["student"], response["total"], response["score"] == 1)
                    for response in question["responses"]
                ]
            )
            discrimination[f"{question['sample']}/{question['id']}"] = index
    return {
        "questions": len(questions),
        "valid_rate": mean(float(valid) for valid in expert),
        "validator": {
            "agreement_with_expert": accuracy(validator, expert),
            "kappa": weighted_kappa(
                [int(v) for v in validator], [int(v) for v in expert], 2, weights="none"
            ),
            "passed": sum(validator),
            "false_pass": sum(v and not e for v, e in zip(validator, expert, strict=True)),
            "false_reject": sum(e and not v for v, e in zip(validator, expert, strict=True)),
        },
        "actual_difficulty": {
            level: {"responses": len(scores), "mean_score": mean(scores)}
            for level, scores in sorted(scores_by_level.items())
        },
        "discrimination": {
            "mean": mean(v for v in discrimination.values() if v is not None),
            "per_question": discrimination,
        },
        "counting_rules": _rules(),
    }


def _rules() -> Sequence[str]:
    return [
        "Valid rate: expert_valid over all sampled questions.",
        "Agreement: Validator VALIDATED = valid; REJECTED = not valid. false_pass: the Validator "
        "passed a question the expert rejected; false_reject: the opposite.",
        "Actual difficulty: the mean score of all responses to questions of a level. An easier "
        "level should show a higher mean.",
        "Discrimination (MCQ only): correct share of the top 27% by total minus the bottom 27%.",
    ]


def difficulty_is_ordered(report: Mapping[str, Any]) -> bool | None:
    """EASY ≥ MEDIUM ≥ HARD in mean score, when the three levels have responses."""
    levels = report["actual_difficulty"]
    order = [levels.get(name, {}).get("mean_score") for name in ("EASY", "MEDIUM", "HARD")]
    if None in order:
        return None
    return order[0] >= order[1] >= order[2]

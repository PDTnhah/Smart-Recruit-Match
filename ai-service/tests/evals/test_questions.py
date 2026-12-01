"""US-6.3 AC-6: validity, difficulty and discrimination of the question bank sample."""

import pytest
from evals_support import EVALS_DATA

from evals.dataset import load_dataset
from evals.questions import difficulty_is_ordered, evaluate_questions


@pytest.fixture
def dataset():
    return load_dataset(EVALS_DATA)


def test_gd5_validity_difficulty_discrimination(dataset):
    report = evaluate_questions(dataset)
    assert report["questions"] == 4
    assert report["valid_rate"] == 0.5  # q-01 and q-02 valid, q-03 and q-04 not
    validator = report["validator"]
    # The Validator passed q-03, which the expert rejected; it agreed on the other three.
    assert validator["agreement_with_expert"] == 0.75
    assert (validator["false_pass"], validator["false_reject"]) == (1, 0)
    levels = report["actual_difficulty"]
    assert levels["EASY"]["mean_score"] > levels["HARD"]["mean_score"]
    assert difficulty_is_ordered(report) is True
    # q-01 is answered right by the strong students and wrong by the weak: it discriminates.
    discrimination = report["discrimination"]["per_question"]
    assert discrimination["review-001/q-01"] == pytest.approx(1.0)
    assert set(discrimination) == {"review-001/q-01", "review-001/q-02", "review-001/q-03"}
    assert report["discrimination"]["mean"] is not None

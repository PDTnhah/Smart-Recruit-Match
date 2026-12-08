"""US-6.3 AC-11: the metrics on values known beforehand."""

import math

import pytest

from evals.metrics import (
    Counts,
    accuracy,
    average_ranks,
    discrimination_index,
    mean_absolute_error,
    micro_macro,
    ndcg_at_k,
    prf1,
    set_counts,
    spearman,
    weighted_kappa,
)


def test_gd2_prf1_counts_sets_once():
    counts = set_counts(["a", "b", "b", "c"], ["a", "c", "d"])
    assert counts == Counts(tp=2, fp=1, fn=1)
    scores = prf1(counts)
    assert scores.precision == pytest.approx(2 / 3)
    assert scores.recall == pytest.approx(2 / 3)
    assert scores.f1 == pytest.approx(2 / 3)


@pytest.mark.parametrize(
    ("predicted", "gold", "expected"),
    [
        ([], [], (1.0, 1.0, 1.0)),  # nothing to find, nothing claimed
        ([], ["a"], (0.0, 0.0, 0.0)),  # claimed nothing, missed one
        (["a"], [], (0.0, 0.0, 0.0)),  # claimed one, nothing to find
    ],
)
def test_gd2_prf1_empty_sides_do_not_divide_by_zero(predicted, gold, expected):
    scores = prf1(set_counts(predicted, gold))
    assert (scores.precision, scores.recall, scores.f1) == expected


def test_gd2_micro_adds_counts_macro_averages_fields():
    # `unused`: no case labelled or predicted it, so it has no score to average.
    result = micro_macro(
        {"skills": Counts(tp=8, fp=2, fn=0), "gpa": Counts(tp=0, fp=0, fn=2), "unused": Counts()}
    )
    micro, macro = result["micro"], result["macro"]
    assert micro.precision == pytest.approx(0.8)
    assert micro.recall == pytest.approx(0.8)
    # skills: P 0.8, R 1.0; gpa claimed nothing and missed two, so P and R are both 0.
    assert macro.precision == pytest.approx((0.8 + 0.0) / 2)
    assert macro.recall == pytest.approx((1.0 + 0.0) / 2)
    assert micro_macro({"unused": Counts()}) == {"micro": None, "macro": None}


def test_gd3_spearman_identical_reversed_and_undefined():
    assert spearman([1, 2, 3, 4], [10, 20, 30, 40]) == pytest.approx(1.0)
    assert spearman([1, 2, 3, 4], [40, 30, 20, 10]) == pytest.approx(-1.0)
    assert spearman([1, 1, 1], [1, 2, 3]) is None
    assert spearman([1], [1]) is None


def test_gd3_spearman_with_ties_uses_average_ranks():
    assert average_ranks([10, 20, 20, 30]) == [1.0, 2.5, 2.5, 4.0]
    # Known value: scipy.stats.spearmanr([1, 2, 2, 3], [1, 3, 2, 4]) = 0.948683...
    assert spearman([1, 2, 2, 3], [1, 3, 2, 4]) == pytest.approx(0.9486832981)


def test_gd3_ndcg_matches_the_worked_example():
    # Wikipedia's NDCG example: relevance 3, 2, 3, 0, 1, 2 gives DCG 6.861, ideal 7.141.
    relevance = [3, 2, 3, 0, 1, 2]
    assert ndcg_at_k(relevance, 6) == pytest.approx(6.861 / 7.141, abs=1e-3)
    assert ndcg_at_k(sorted(relevance, reverse=True), 3) == pytest.approx(1.0)
    # k = 1: the AI put a gain of 3 first and the best is 3.
    assert ndcg_at_k(relevance, 1) == pytest.approx(1.0)
    # k = 2: DCG = 3 + 2 / log2(3); ideal = 3 + 3 / log2(3).
    expected = (3 + 2 / math.log2(3)) / (3 + 3 / math.log2(3))
    assert ndcg_at_k(relevance, 2) == pytest.approx(expected)
    assert ndcg_at_k([0, 0, 0], 3) is None
    with pytest.raises(ValueError):
        ndcg_at_k(relevance, 0)


def test_gd6_mae():
    assert mean_absolute_error([1, 4, 6], [2, 4, 3]) == pytest.approx(4 / 3)
    assert mean_absolute_error([], []) is None


def test_gd6_kappa_two_by_two_published_example():
    # Wikipedia's Cohen's kappa example: 20 yes/yes, 5 yes/no, 10 no/yes, 15 no/no → κ = 0.4.
    first = [1] * 20 + [1] * 5 + [0] * 10 + [0] * 15
    second = [1] * 20 + [0] * 5 + [1] * 10 + [0] * 15
    assert weighted_kappa(first, second, 2, weights="none") == pytest.approx(0.4)
    # With two categories every weighting is the same as plain kappa.
    assert weighted_kappa(first, second, 2) == pytest.approx(0.4)


def test_gd6_weighted_kappa_by_hand():
    # Ratings (0,0) and (2,1) over three categories: observed cost 0.5·0.25 = 0.125,
    # expected cost 0.25·(0 + 0.25 + 1 + 0.25) = 0.375, so κ = 1 − 0.125 / 0.375 = 2/3.
    assert weighted_kappa([0, 2], [0, 1], 3) == pytest.approx(2 / 3)
    # Linear weights: observed 0.5·0.5 = 0.25, expected 0.25·(0 + 0.5 + 1 + 0.5) = 0.5 → κ = 0.5.
    assert weighted_kappa([0, 2], [0, 1], 3, weights="linear") == pytest.approx(0.5)


def test_gd6_kappa_perfect_and_degenerate():
    assert weighted_kappa([0, 1, 2, 3], [0, 1, 2, 3], 4) == pytest.approx(1.0)
    assert weighted_kappa([2, 2, 2], [2, 2, 2], 4) == 1.0  # one category on both sides
    assert weighted_kappa([], [], 4) is None
    assert weighted_kappa([0], [0], 1) is None
    with pytest.raises(ValueError):
        weighted_kappa([0, 5], [0, 1], 3)


def test_accuracy():
    assert accuracy(["a", "b"], ["a", "c"]) == 0.5
    assert accuracy([], []) is None


def test_gd5_discrimination_index_upper_minus_lower_group():
    # 11 examinees: groups of round(0.27 · 11) = 3. Top three answered right, bottom three wrong.
    rows = [(f"s{i:02d}", float(100 - i), i < 3 or i == 5) for i in range(11)]
    assert discrimination_index(rows) == pytest.approx(1.0)
    reverse = [(sid, score, not right) for sid, score, right in rows]
    assert discrimination_index(reverse) == pytest.approx(-1.0)
    # An easy item everyone gets right does not discriminate.
    assert discrimination_index([(sid, score, True) for sid, score, _ in rows]) == 0.0


def test_gd5_discrimination_index_ignores_input_order_and_needs_two_examinees():
    rows = [("a", 10.0, True), ("b", 10.0, False), ("c", 5.0, False), ("d", 1.0, False)]
    assert discrimination_index(rows) == discrimination_index(list(reversed(rows)))
    assert discrimination_index([("a", 1.0, True)]) is None

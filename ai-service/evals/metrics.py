"""Metrics of the AI evaluation (US-6.3 AC-3, AC-4, AC-6, AC-7, AC-11), in plain Python.

ARCHITECTURE › Tech stack lists neither scipy nor scikit-learn, so each metric is written here
and checked on known values in tests/evals/test_metrics.py. Every function returns `None` where
the metric is undefined (a ranking without variance, an empty set of cases) instead of dividing by
zero; reports print that as `null`.

Conventions
- Precision/recall/F1 (`prf1`): TP = |predicted ∩ gold|, FP = |predicted − gold|,
  FN = |gold − predicted|. When a denominator is 0, the ratio is 1.0 if the other side is empty
  too (nothing to find and nothing claimed) and 0.0 otherwise. F1 is 0 when P + R = 0.
- Spearman ρ: Pearson correlation of the average ranks, so ties are handled.
- NDCG@k: DCG with gain `rel` (linear) and discount 1/log2(position + 1), over the first k items
  of the ranking being judged, divided by the DCG of the best order of the same items.
- Weighted kappa: quadratic weights (i − j)² / (K − 1)² over the categories 0 … K − 1.
- Discrimination: share correct in the top 27% minus share correct in the bottom 27% by total
  score (US-6.3 AC-6).
"""

import math
from collections import Counter
from collections.abc import Hashable, Iterable, Mapping, Sequence
from dataclasses import dataclass

GROUP_SHARE = 0.27
"""Size of the upper and lower group of the discrimination index."""


@dataclass(frozen=True)
class Counts:
    """TP, FP and FN of one field, summed over the cases."""

    tp: int = 0
    fp: int = 0
    fn: int = 0

    def __add__(self, other: "Counts") -> "Counts":
        return Counts(self.tp + other.tp, self.fp + other.fp, self.fn + other.fn)


@dataclass(frozen=True)
class PRF1:
    precision: float
    recall: float
    f1: float


def set_counts(predicted: Iterable[Hashable], gold: Iterable[Hashable]) -> Counts:
    """Counts of one case, both sides as sets: a repeated item counts once."""
    predicted_set, gold_set = set(predicted), set(gold)
    return Counts(
        tp=len(predicted_set & gold_set),
        fp=len(predicted_set - gold_set),
        fn=len(gold_set - predicted_set),
    )


def _ratio(hits: int, total: int, other_side_empty: bool) -> float:
    if total == 0:
        return 1.0 if other_side_empty else 0.0
    return hits / total


def prf1(counts: Counts) -> PRF1:
    precision = _ratio(counts.tp, counts.tp + counts.fp, counts.fn == 0)
    recall = _ratio(counts.tp, counts.tp + counts.fn, counts.fp == 0)
    f1 = 0.0 if precision + recall == 0 else 2 * precision * recall / (precision + recall)
    return PRF1(precision, recall, f1)


def micro_macro(by_field: Mapping[str, Counts]) -> dict[str, PRF1 | None]:
    """Micro: the counts of every field added up. Macro: the mean of the per-field P, R and F1.
    A field no case labelled or predicted has no score (not a perfect one) and is left out. Both
    are None when no field is left."""
    observed = [counts for counts in by_field.values() if counts != Counts()]
    if not observed:
        return {"micro": None, "macro": None}
    total = Counts()
    for counts in observed:
        total += counts
    scores = [prf1(counts) for counts in observed]
    count = len(scores)
    macro = PRF1(
        precision=sum(s.precision for s in scores) / count,
        recall=sum(s.recall for s in scores) / count,
        f1=sum(s.f1 for s in scores) / count,
    )
    return {"micro": prf1(total), "macro": macro}


def average_ranks(values: Sequence[float]) -> list[float]:
    """1-based ranks, smallest value first; tied values share the mean of their positions."""
    order = sorted(range(len(values)), key=lambda index: values[index])
    ranks = [0.0] * len(values)
    start = 0
    while start < len(order):
        end = start
        while end + 1 < len(order) and values[order[end + 1]] == values[order[start]]:
            end += 1
        mean_rank = (start + end) / 2 + 1
        for position in range(start, end + 1):
            ranks[order[position]] = mean_rank
        start = end + 1
    return ranks


def pearson(xs: Sequence[float], ys: Sequence[float]) -> float | None:
    if len(xs) != len(ys):
        raise ValueError("the two series must have the same length")
    if len(xs) < 2:
        return None
    mean_x, mean_y = sum(xs) / len(xs), sum(ys) / len(ys)
    covariance = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys, strict=True))
    spread_x = sum((x - mean_x) ** 2 for x in xs)
    spread_y = sum((y - mean_y) ** 2 for y in ys)
    if spread_x == 0 or spread_y == 0:
        return None
    return covariance / math.sqrt(spread_x * spread_y)


def spearman(xs: Sequence[float], ys: Sequence[float]) -> float | None:
    """ρ of two scores of the same items, in the same order. Higher score = better on both sides;
    rank lists where 1 is best must be negated first. None when either side has no variance."""
    return pearson(average_ranks(xs), average_ranks(ys))


def dcg(gains: Sequence[float]) -> float:
    return sum(gain / math.log2(position + 2) for position, gain in enumerate(gains))


def ndcg_at_k(ranked_relevance: Sequence[float], k: int) -> float | None:
    """`ranked_relevance` is the relevance (from the human side) of the items in the order the AI
    ranks them, best first. None when the best order has no gain at all."""
    if k < 1:
        raise ValueError("k must be at least 1")
    ideal = dcg(sorted(ranked_relevance, reverse=True)[:k])
    if ideal == 0:
        return None
    return dcg(ranked_relevance[:k]) / ideal


def mean(values: Iterable[float]) -> float | None:
    items = list(values)
    return sum(items) / len(items) if items else None


def mean_absolute_error(predicted: Sequence[float], gold: Sequence[float]) -> float | None:
    if len(predicted) != len(gold):
        raise ValueError("the two series must have the same length")
    return mean(abs(p - g) for p, g in zip(predicted, gold, strict=True))


def accuracy(predicted: Sequence[Hashable], gold: Sequence[Hashable]) -> float | None:
    if len(predicted) != len(gold):
        raise ValueError("the two series must have the same length")
    return mean(float(p == g) for p, g in zip(predicted, gold, strict=True))


def weighted_kappa(
    first: Sequence[int], second: Sequence[int], categories: int, *, weights: str = "quadratic"
) -> float | None:
    """Cohen's kappa of two ratings in 0 … categories − 1. `weights` is "quadratic", "linear" or
    "none" (plain kappa). Rating the same single category on both sides is perfect agreement: 1.0.
    None when there is no case or only one category exists."""
    if len(first) != len(second):
        raise ValueError("the two series must have the same length")
    if weights not in ("quadratic", "linear", "none"):
        raise ValueError(f"unknown weights {weights!r}")
    total = len(first)
    if total == 0 or categories < 2:
        return None
    for value in (*first, *second):
        if not 0 <= value < categories:
            raise ValueError(f"rating {value} outside 0 … {categories - 1}")

    def weight(i: int, j: int) -> float:
        if weights == "none":
            return float(i != j)
        distance = abs(i - j) / (categories - 1)
        return distance**2 if weights == "quadratic" else distance

    observed = Counter(zip(first, second, strict=True))
    marginal_first, marginal_second = Counter(first), Counter(second)
    observed_cost = sum(weight(i, j) * n / total for (i, j), n in observed.items())
    expected_cost = sum(
        weight(i, j) * (marginal_first[i] / total) * (marginal_second[j] / total)
        for i in marginal_first
        for j in marginal_second
    )
    if expected_cost == 0:
        return 1.0
    return 1 - observed_cost / expected_cost


def discrimination_index(rows: Sequence[tuple[str, float, bool]]) -> float | None:
    """`rows` are (examinee id, total score, answered this question correctly). The upper and
    lower group each take round(27%) of the examinees, at least one; ties in the total are broken
    by id so the result does not depend on the input order. None under two examinees."""
    if len(rows) < 2:
        return None
    ordered = sorted(rows, key=lambda row: (-row[1], row[0]))
    size = max(1, round(GROUP_SHARE * len(ordered)))
    upper, lower = ordered[:size], ordered[-size:]
    return sum(row[2] for row in upper) / size - sum(row[2] for row in lower) / size

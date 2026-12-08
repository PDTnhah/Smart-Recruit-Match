"""The metrics every method is measured by (US-6.4 AC-8).

PRD › Chỉ số đánh giá hệ thống, row *Phân bổ*.

One function, `measure`, for all four methods. The definitions live in `DEFINITIONS`, which every
report prints next to the numbers.
"""

import statistics

from allocsim.baselines.common import Outcome, held_counts
from allocsim.scenario import Scenario, capacity_of, preferences_of, quota_of, s_final_of

DEFINITIONS = {
    "fill_rate_capacity": "Tỷ lệ lấp đầy theo sức chứa: Σ_j min(đề cử_j, C_j) / Σ_j C_j.",
    "fill_rate_quota": (
        "Tỷ lệ lấp đầy theo chỉ tiêu: Σ_j min(đề cử_j, chỉ tiêu_j) / Σ_j chỉ tiêu_j."
    ),
    "placed_rate": "Tỷ lệ SV có đề cử: số SV được xếp vào một JD / tổng số SV.",
    "nv1_rate": "Tỷ lệ vào NV1: số SV được xếp vào NV1 của mình / tổng số SV.",
    "top3_rate": "Tỷ lệ vào top-3: số SV được xếp vào NV1, NV2 hoặc NV3 / tổng số SV.",
    "received_ratio_std": (
        "Độ lệch chuẩn (tổng thể) của hồ sơ JD nhận / chỉ tiêu_j giữa các JD. Hồ sơ JD nhận: "
        "mọi hồ sơ nộp tới JD ở tự do ứng tuyển, số đề cử ở các phương án còn lại."
    ),
    "blocking_pairs": (
        "Số cặp bất ổn định (SV a, JD x): a xếp x trên kết quả của mình (hoặc chưa có đề cử) và x "
        "còn suất hoặc đang giữ người xếp dưới a; đếm bằng checkStability() của engine."
    ),
    "total_s_final": "Tổng S_final của các cặp được xếp (điểm), mục tiêu của phương án tối ưu.",
}

METRICS = tuple(DEFINITIONS)


def measure(scenario: Scenario, outcome: Outcome, blocking_pairs: int) -> dict[str, float | int]:
    """`blocking_pairs` comes from `NodeEngine.blocking_pairs`, i.e. checkStability (AC-8)."""
    capacity = capacity_of(scenario)
    quota = quota_of(scenario)
    preferences = preferences_of(scenario)
    scores = s_final_of(scenario)
    held = held_counts(list(capacity), outcome.assignment)
    students = len(preferences)

    def rank_of(student: str) -> int | None:
        jd = outcome.assignment.get(student)
        return None if jd is None else preferences[student].index(jd)

    ranks = [rank_of(student) for student in preferences]
    ratios = [outcome.received[jd] / quota[jd] for jd in capacity]
    return {
        "fill_rate_capacity": _ratio(
            sum(min(held[jd], capacity[jd]) for jd in capacity), sum(capacity.values())
        ),
        "fill_rate_quota": _ratio(
            sum(min(held[jd], quota[jd]) for jd in capacity), sum(quota.values())
        ),
        "placed_rate": _ratio(sum(r is not None for r in ranks), students),
        "nv1_rate": _ratio(sum(r == 0 for r in ranks), students),
        "top3_rate": _ratio(sum(r is not None and r < 3 for r in ranks), students),
        "received_ratio_std": round(statistics.pstdev(ratios), 6) if ratios else 0.0,
        "blocking_pairs": blocking_pairs,
        "total_s_final": sum(scores[(s, jd)] for s, jd in outcome.assignment.items()) / 100,
    }


def _ratio(numerator: int, denominator: int) -> float:
    return round(numerator / denominator, 6) if denominator else 0.0

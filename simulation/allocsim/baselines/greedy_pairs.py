"""Baseline 2 – greedy by pair (PRD › Phương án đối chứng; US-6.4 AC-6).

Every (student, JD) preference pair, by S_final descending, is assigned when the student has no
nomination yet and the JD still has a seat. NV order is ignored. Pairs with the same S_final go by
JD id, then by the student's place in that JD's rank order from the engine's `compareAt` (AC-4),
so no tie-break rule is written here.
"""

from allocsim.baselines.common import Outcome, held_counts
from allocsim.scenario import Scenario, capacity_of, s_final_of

METHOD = "greedy_pairs"


def greedy_pairs(scenario: Scenario, rank_order: dict[str, list[str]]) -> Outcome:
    capacity = capacity_of(scenario)
    position = {
        jd: {student: place for place, student in enumerate(ranked)}
        for jd, ranked in rank_order.items()
    }
    pairs = sorted(
        s_final_of(scenario).items(),
        key=lambda item: (-item[1], item[0][1], position[item[0][1]][item[0][0]]),
    )

    seats_left = dict(capacity)
    assignment: dict[str, str] = {}
    for (student, jd), _ in pairs:
        if student not in assignment and seats_left[jd] > 0:
            assignment[student] = jd
            seats_left[jd] -= 1
    return Outcome(
        method=METHOD,
        assignment=assignment,
        received=held_counts(list(capacity), assignment),
    )

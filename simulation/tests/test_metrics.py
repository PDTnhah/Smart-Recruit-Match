from conftest import make_scenario

from allocsim.baselines.common import Outcome
from allocsim.experiment import Case, Experiment, outcomes_of
from allocsim.generator import ScenarioParams, generate
from allocsim.metrics import measure


def test_gd7_da_has_zero_blocking_pairs(engine):
    scenario = generate(ScenarioParams(students=200, jds=20, skew=0.6), seed=11)
    [da] = engine.allocate([scenario])
    assert da.stability == {"ok": True, "violations": []}
    case = Case(0.6, 11, scenario)
    outcomes = outcomes_of(Experiment("t", ""), case, da)
    [counts] = engine.blocking_pairs([(scenario, {o.method: o.assignment for o in outcomes})])
    assert counts["deferred_acceptance"] == 0
    assert counts["free_application"] > 0 and counts["greedy_pairs"] > 0
    # US-5.9: the global assignment is not stable by design.
    assert counts["global_assignment"] > 0


def test_metrics_same_definition_for_all_methods():
    # k = 1, so C_j = quota: P 1, Q 2.
    scenario = make_scenario(
        {"P": 1, "Q": 2},
        {"a": [("P", 90, 0), ("Q", 80, 0)], "b": [("Q", 70, 0)], "c": [("P", 60, 0), ("Q", 65, 0)]},
    )
    assignment = {"a": "Q", "c": "P"}  # a in NV2, c in NV1, b unplaced
    received = {"P": 2, "Q": 2}
    expected = {
        "fill_rate_capacity": round(2 / 3, 6),
        "fill_rate_quota": round(2 / 3, 6),
        "placed_rate": round(2 / 3, 6),
        "nv1_rate": round(1 / 3, 6),
        "top3_rate": round(2 / 3, 6),
        "received_ratio_std": 0.5,  # population std of 2/1 and 2/2
        "blocking_pairs": 4,  # passed through from checkStability
        "total_s_final": 140.0,
    }
    for method in ("deferred_acceptance", "free_application", "greedy_pairs", "global_optimum"):
        assert measure(scenario, Outcome(method, assignment, received), 4) == expected

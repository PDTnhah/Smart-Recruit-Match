import itertools

from conftest import make_scenario

from allocsim.baselines.free_application import free_application
from allocsim.baselines.global_optimum import GlobalOptimumParams, global_optimum
from allocsim.baselines.greedy_pairs import greedy_pairs
from allocsim.generator import ScenarioParams, generate
from allocsim.scenario import s_final_of


def test_baselines_use_ts_rank_order_for_ties(engine):
    # X and Y tie on S_final at P; Y has the higher S_test, so the engine ranks Y first, although
    # X comes first by id.
    scenario = make_scenario({"P": 1}, {"X": [("P", 80, 60)], "Y": [("P", 80, 70)]})
    [da] = engine.allocate([scenario])
    assert da.rank_order == {"P": ["Y", "X"]}
    assert greedy_pairs(scenario, da.rank_order).assignment == {"Y": "P"}
    assert free_application(scenario, da.rank_order).assignment == {"Y": "P"}
    # The baselines follow whatever order they are given: no tie-break of their own.
    assert greedy_pairs(scenario, {"P": ["X", "Y"]}).assignment == {"X": "P"}


def test_free_application_follows_documented_assumption():
    scenario = make_scenario(
        {"P": 1, "Q": 1},
        {"a": [("P", 90, 0), ("Q", 90, 0)], "b": [("P", 70, 0), ("Q", 70, 0)], "c": [("Q", 50, 0)]},
    )
    rank_order = {"P": ["a", "b"], "Q": ["a", "b", "c"]}

    every_nv = free_application(scenario, rank_order, apply_to="all")
    # P and Q both pick a, who keeps NV1; Q's seat stays empty, nobody is picked again.
    assert every_nv.assignment == {"a": "P"}
    assert every_nv.received == {"P": 2, "Q": 3}
    assert "suất bị bỏ không được lấp lại" in every_nv.info["assumption"]

    nv1_only = free_application(scenario, rank_order, apply_to="nv1")
    assert nv1_only.assignment == {"a": "P", "c": "Q"}
    assert nv1_only.received == {"P": 2, "Q": 1}


def test_greedy_pairs_ignores_preference_order():
    # a prefers P, but (a, Q) has the highest S_final of all pairs, so greedy gives a Q (NV2).
    scenario = make_scenario(
        {"P": 1, "Q": 1}, {"a": [("P", 60, 0), ("Q", 90, 0)], "b": [("Q", 80, 0)]}
    )
    outcome = greedy_pairs(scenario, {"P": ["a"], "Q": ["a", "b"]})
    assert outcome.assignment == {"a": "Q"}
    assert outcome.received == {"P": 0, "Q": 1}


def test_global_optimum_maximizes_total_score_and_is_deterministic():
    scenario = generate(
        ScenarioParams(students=8, jds=4, quota_min=1, quota_max=2, k=1, skew=0.5), seed=3
    )
    scores = s_final_of(scenario)
    capacity = {jd["id"]: jd["capacity"] for jd in scenario["jds"]}
    options = [[None, *(p["jd"] for p in s["preferences"])] for s in scenario["students"]]
    best = 0
    for choice in itertools.product(*options):
        if all(choice.count(jd) <= seats for jd, seats in capacity.items()):
            ids = [s["id"] for s in scenario["students"]]
            total = sum(scores[(s, jd)] for s, jd in zip(ids, choice, strict=True) if jd)
            best = max(best, total)

    first = global_optimum(scenario)
    assert first.info["status"] == "OPTIMAL"
    assert first.info["objective_x100"] == best
    assert sum(scores[pair] for pair in first.assignment.items()) == best
    assert global_optimum(scenario).assignment == first.assignment

    # Soft minimum m_j: Q gets a dossier once it is on, at the cost of the total.
    small = make_scenario(
        {"P": 2, "Q": 1}, {"a": [("P", 90, 0), ("Q", 50, 0)], "b": [("P", 80, 0), ("Q", 45, 0)]}
    )
    assert global_optimum(small).assignment == {"a": "P", "b": "P"}
    with_min = global_optimum(small, GlobalOptimumParams(min_per_jd=1))
    assert with_min.assignment == {"a": "P", "b": "Q"}


def test_gd7_global_assignment_engine_equals_cp_sat_optimum(engine):
    # US-5.9 AC-9, Global_Assignment_Optimization_CV_JD.md › 8: Backend = 2, Data = 1.
    seats = make_scenario(
        {"Backend": 2, "Data": 1},
        {
            "Lan": [("Backend", 90, 90), ("Data", 85, 85)],
            "Minh": [("Backend", 88, 88), ("Data", 40, 40)],
            "Hoa": [("Backend", 75, 75), ("Data", 45, 45)],
            "Tuấn": [("Backend", 70, 70), ("Data", 50, 50)],
        },
    )
    [run] = engine.allocate([seats])
    assert run.global_assignment["optimality"] == {"ok": True, "violations": []}
    assert run.global_assignment_of == {"Minh": "Backend", "Hoa": "Backend", "Lan": "Data"}
    assert run.global_assignment["objective_x100"] == 24_800
    assert global_optimum(seats).info["objective_x100"] == 24_800
    # DA keeps Lan at her NV1: 228.
    assert run.assignment == {"Lan": "Backend", "Minh": "Backend", "Tuấn": "Data"}

    # Generated scenarios: the engine's total equals CP-SAT's on every one.
    scenarios = [generate(ScenarioParams(students=60, jds=8, skew=skew), 3) for skew in (0.0, 0.6)]
    for scenario, generated in zip(scenarios, engine.allocate(scenarios), strict=True):
        assert generated.global_assignment["optimality"]["ok"]
        assert (
            generated.global_assignment["objective_x100"]
            == global_optimum(scenario).info["objective_x100"]
        )

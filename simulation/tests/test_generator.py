from dataclasses import replace

from allocsim.generator import ScenarioParams, capacity, generate
from allocsim.scenario import canonical_bytes


def test_same_params_and_seed_give_identical_bytes():
    params = ScenarioParams(students=60, jds=8, skew=0.5)
    first = canonical_bytes(generate(params, seed=7))
    assert first == canonical_bytes(generate(params, seed=7))
    assert first != canonical_bytes(generate(params, seed=8))

    scenario = generate(params, seed=7)
    for jd in scenario["jds"]:
        assert jd["capacity"] == capacity(jd["quota"], params.k)
    assert capacity(10, 1.1) == 11  # k read as an exact decimal, as computeCapacity does
    pref = scenario["students"][0]["preferences"][0]
    assert all(isinstance(pref[key], int) for key in ("s_final", "s_test", "s_cv"))
    assert pref["s_cv"] >= params.theta_cv * 100 and pref["s_test"] >= params.theta_test * 100


def test_p1_higher_skew_concentrates_nv1_on_hot_jds():
    params = ScenarioParams(students=4000, jds=10, hot_fraction=0.2)
    shares = []
    for skew in (0.0, 0.3, 0.7):
        stats = generate(replace(params, skew=skew), seed=1)["meta"]["stats"]
        shares.append(stats["nv1_hot_share"])
        # One draw lands in the hot group with probability h + skew · (1 − h), h = 0.2.
        assert abs(stats["nv1_hot_share"] - (0.2 + skew * 0.8)) < 0.03
    assert shares[0] < shares[1] < shares[2]

    even = generate(params, seed=1)["meta"]["stats"]
    # skew 0: NV1 spread evenly, 400 per JD expected (binomial sd ≈ 19).
    assert 400 - 80 < even["nv1_min_per_jd"] <= even["nv1_max_per_jd"] < 400 + 80

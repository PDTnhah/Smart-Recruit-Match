"""Synthetic campaigns whose preferences crowd into a few "hot" JDs (US-6.4 AC-1, AC-2).

PRD › Chỉ số đánh giá hệ thống allows simulated data while no real campaign has closed. Every
preference generated here is a valid one: the pair already passed BR-07 (hard conditions, θ_cv,
θ_test), as the engine's input expects, so S_cv ≥ θ_cv and S_test ≥ θ_test.

Model (all parameters in `ScenarioParams`):

- A fraction `hot_fraction` of the JDs is "hot". Each preference is drawn without replacement
  with weight `w` for a hot JD and 1 for the others, where `w` makes one draw land in the hot
  group with probability `h + skew · (1 − h)`, `h` being the hot share of JDs. `skew = 0` gives
  every JD the same chance (NV1 spread evenly), `skew → 1` sends every draw to the hot group.
- Student i has an ability `a_i ~ N(0, 1)`; a pair's score is
  `mean + sd · (ρ · a_i + √(1 − ρ²) · ε)`, clamped to [θ, 100], rounded to 2 decimals.
  S_final = α · S_cv + β · S_test, half-up to 2 decimals (PRD › Điểm tổng hợp).
- GPA (tie-break) follows the ability; a share `gpa_missing_rate` has none (CONTEXT D63).
- C_j = ⌈quota_j × k⌉ in exact decimal arithmetic, as `computeCapacity` reads k.

Only `random.Random(seed).random()` and `.gauss()` are drawn, in a fixed order, so the same
parameters and seed give the same bytes (AC-1).
"""

import math
import random
from dataclasses import asdict, dataclass
from fractions import Fraction

from allocsim.scenario import FORMAT, Scenario

GENERATOR_VERSION = "allocsim-generator/1"

# Tests open on 2026-11-01 00:00 UTC; submissions spread over the testing window.
TESTING_START_MS = 1_793_491_200_000
TESTING_WINDOW_MS = 3 * 24 * 3600 * 1000


@dataclass(frozen=True)
class ScenarioParams:
    students: int = 500
    jds: int = 50
    quota_min: int = 2
    quota_max: int = 10
    # N_NV and k mirror DEFAULT_CAMPAIGN_CONFIG (n_nv: CONTEXT D47; k: PRD Q3 Đề xuất).
    n_nv: int = 3
    k: float = 1.5
    hot_fraction: float = 0.1
    skew: float = 0.0
    alpha: float = 0.4
    beta: float = 0.6
    theta_cv: float = 50.0
    theta_test: float = 40.0
    cv_mean: float = 70.0
    cv_sd: float = 12.0
    test_mean: float = 65.0
    test_sd: float = 15.0
    # ρ: how much a student's scores at different JDs move together.
    ability_weight: float = 0.7
    gpa_missing_rate: float = 0.05

    def validate(self) -> None:
        if not 0 <= self.skew < 1:
            raise ValueError("skew must be in [0, 1)")
        if not 0 < self.hot_fraction < 1:
            raise ValueError("hot_fraction must be in (0, 1)")
        if self.n_nv > self.jds:
            raise ValueError("n_nv cannot exceed the number of JDs")
        if not 1 <= self.quota_min <= self.quota_max:
            raise ValueError("need 1 ≤ quota_min ≤ quota_max")
        if round(self.alpha * 100) + round(self.beta * 100) != 100:
            raise ValueError("alpha + beta must be 1")


def hot_count(params: ScenarioParams) -> int:
    return max(1, round(params.jds * params.hot_fraction))


def hot_weight(params: ScenarioParams) -> float:
    """Weight of a hot JD (others weigh 1) so one draw lands in the hot group with
    probability h + skew · (1 − h)."""
    hot = hot_count(params)
    h = hot / params.jds
    p = h + params.skew * (1 - h)
    return p * (params.jds - hot) / (hot * (1 - p))


def capacity(quota: int, k: float) -> int:
    """⌈quota × k⌉ with k read as its exact decimal (`1.1` = 11/10), like computeCapacity."""
    return math.ceil(Fraction(repr(k)) * quota)


def generate(params: ScenarioParams, seed: int) -> Scenario:
    params.validate()
    rng = random.Random(seed)
    hot = hot_count(params)
    weight = hot_weight(params)

    jds = []
    for index in range(params.jds):
        quota = params.quota_min + int(rng.random() * (params.quota_max - params.quota_min + 1))
        jds.append(
            {
                "id": f"JD{index + 1:03d}",
                "quota": quota,
                "capacity": capacity(quota, params.k),
                "hot": index < hot,
            }
        )
    weights = [weight if jd["hot"] else 1.0 for jd in jds]

    rho = params.ability_weight
    spread = math.sqrt(1 - rho * rho)
    alpha_x100 = round(params.alpha * 100)
    beta_x100 = round(params.beta * 100)

    def pair_score(ability: float, mean: float, sd: float, floor: float) -> int:
        value = mean + sd * (rho * ability + spread * rng.gauss(0.0, 1.0))
        return min(10_000, max(round(floor * 100), round(value * 100)))

    students = []
    for index in range(params.students):
        ability = rng.gauss(0.0, 1.0)
        gpa_noise = rng.gauss(0.0, 1.0)
        gpa = None
        if rng.random() >= params.gpa_missing_rate:
            gpa = min(400, max(200, round(300 + 35 * ability + 25 * gpa_noise)))
        preferences = []
        for jd_index in _draw_without_replacement(rng, weights, params.n_nv):
            s_cv = pair_score(ability, params.cv_mean, params.cv_sd, params.theta_cv)
            s_test = pair_score(ability, params.test_mean, params.test_sd, params.theta_test)
            preferences.append(
                {
                    "jd": jds[jd_index]["id"],
                    "s_cv": s_cv,
                    "s_test": s_test,
                    # Non-negative, so floor((x + 50) / 100) is half-up (@srm/shared/scoring).
                    "s_final": (alpha_x100 * s_cv + beta_x100 * s_test + 50) // 100,
                    "submitted_at": TESTING_START_MS + int(rng.random() * TESTING_WINDOW_MS),
                }
            )
        code = f"SV{index + 1:05d}"
        students.append({"id": code, "code": code, "gpa": gpa, "preferences": preferences})

    return {
        "format": FORMAT,
        "k": params.k,
        "meta": {
            "generator_version": GENERATOR_VERSION,
            "params": asdict(params),
            "seed": seed,
            "stats": preference_stats({"jds": jds, "students": students}),
        },
        "jds": jds,
        "students": students,
    }


def _draw_without_replacement(rng: random.Random, weights: list[float], count: int) -> list[int]:
    remaining = list(range(len(weights)))
    picked = []
    for _ in range(count):
        total = sum(weights[i] for i in remaining)
        target = rng.random() * total
        chosen = remaining[-1]
        for i in remaining:
            target -= weights[i]
            if target < 0:
                chosen = i
                break
        picked.append(chosen)
        remaining.remove(chosen)
    return picked


def preference_stats(scenario: Scenario) -> dict:
    """What the scenario report prints (AC-2): where NV1 actually landed, and the demand per JD."""
    hot = {jd["id"] for jd in scenario["jds"] if jd["hot"]}
    nv1 = [s["preferences"][0]["jd"] for s in scenario["students"] if s["preferences"]]
    nv1_per_jd = {jd["id"]: 0 for jd in scenario["jds"]}
    for jd in nv1:
        nv1_per_jd[jd] += 1
    total_quota = sum(jd["quota"] for jd in scenario["jds"])
    total_capacity = sum(jd["capacity"] for jd in scenario["jds"])
    return {
        "hot_jds": len(hot),
        "nv1_hot_share": round(sum(jd in hot for jd in nv1) / len(nv1), 4) if nv1 else 0.0,
        "nv1_max_per_jd": max(nv1_per_jd.values(), default=0),
        "nv1_min_per_jd": min(nv1_per_jd.values(), default=0),
        "total_quota": total_quota,
        "total_capacity": total_capacity,
        "students": len(scenario["students"]),
    }

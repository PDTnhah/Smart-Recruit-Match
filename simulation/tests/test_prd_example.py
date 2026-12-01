import re

from allocsim.baselines.free_application import free_application
from allocsim.engine import SIMULATION_DIR
from allocsim.scenario import load

PRD_EXAMPLE = SIMULATION_DIR / "scenarios" / "prd_example.json"


def test_gd7_da_via_engine_runner_passes_check_stability(engine):
    [da] = engine.allocate([load(PRD_EXAMPLE)])
    assert da.stability == {"ok": True, "violations": []}
    assert da.capacity == {"A": 1, "B": 2, "C": 1}  # computeCapacity agrees with the file

    # The simulation has no second Deferred Acceptance: it only calls the engine (AC-3).
    second_da = re.compile(r"def .*deferred|gale.?shapley", re.IGNORECASE)
    sources = [p for p in SIMULATION_DIR.rglob("*.py") if ".venv" not in p.parts]
    sources = [p for p in sources if "tests" not in p.parts]
    assert sources
    assert not [p for p in sources if second_da.search(p.read_text(encoding="utf-8"))]


def test_gd7_prd_example_a_binh_b_chi_an_c_dung(engine):
    [da] = engine.allocate([load(PRD_EXAMPLE)])
    assert da.held == {"A": ["Bình"], "B": ["Chi", "An"], "C": ["Dũng"]}
    assert da.unassigned == []


def test_free_application_prd_example_overloads_a(engine):
    scenario = load(PRD_EXAMPLE)
    [da] = engine.allocate([scenario])

    # PRD: "tự do ứng tuyển theo NV1: A nhận 3 hồ sơ cho 1 suất, B nhận 1 hồ sơ cho 2 suất,
    # C không có hồ sơ nào".
    nv1 = free_application(scenario, da.rank_order, apply_to="nv1")
    assert nv1.received == {"A": 3, "B": 1, "C": 0}
    assert nv1.assignment == {"Bình": "A", "Dũng": "B"}

    # Applying to every NV spreads the dossiers; here HR's picks happen to match DA.
    every_nv = free_application(scenario, da.rank_order, apply_to="all")
    assert every_nv.received == {"A": 3, "B": 3, "C": 3}
    assert every_nv.assignment == da.assignment

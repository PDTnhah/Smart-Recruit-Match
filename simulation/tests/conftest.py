import pytest

from allocsim.engine import BUILD_HINT, REPO_DIR, NodeEngine
from allocsim.scenario import FORMAT

ENGINE_BUILD = REPO_DIR / "apps/api/dist/modules/allocation/domain/index.js"


@pytest.fixture(scope="session")
def engine() -> NodeEngine:
    """The real engine of US-5.1 through the runner: tests that need it fail without the build."""
    if not ENGINE_BUILD.exists():
        pytest.fail(f"no build of the allocation engine: {BUILD_HINT}")
    return NodeEngine()


def make_scenario(jds: dict[str, int], students: dict[str, list[tuple]], k: float = 1) -> dict:
    """A hand-made scenario. `jds`: id → quota (C_j = quota when k = 1). `students`: id →
    [(jd, s_final, s_test)] in NV order; every other rank field ties, codes follow the ids."""
    return {
        "format": FORMAT,
        "k": k,
        "meta": {},
        "jds": [{"id": j, "quota": q, "capacity": q, "hot": False} for j, q in jds.items()],
        "students": [
            {
                "id": student,
                "code": f"SV-{student}",
                "gpa": 300,
                "preferences": [
                    {
                        "jd": jd,
                        "s_final": s_final * 100,
                        "s_test": s_test * 100,
                        "s_cv": 6000,
                        "submitted_at": 0,
                    }
                    for jd, s_final, s_test in prefs
                ],
            }
            for student, prefs in students.items()
        ],
    }

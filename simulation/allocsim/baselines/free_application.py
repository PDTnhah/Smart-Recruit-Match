"""Baseline 1 – free application (PRD › Phương án đối chứng; US-6.4 AC-5, CONTEXT D70).

PRD only says "each student sends a dossier to every NV, HR filters". Modelling assumption
(printed in every report as `ASSUMPTION`):

1. Each student applies to every NV (`apply_to="all"`), or only to NV1 (`apply_to="nv1"`, the
   wording of PRD › Ví dụ minh họa).
2. Each JD's HR picks, once, the C_j best-ranked applicants it received, ranked by the engine's
   `compareAt` (AC-4). HR does not know whom the other JDs picked.
3. A student picked by several JDs keeps the one highest in their NV order.
4. A seat given up that way stays empty: nobody is picked again.
"""

from allocsim.baselines.common import Outcome
from allocsim.scenario import Scenario, capacity_of, preferences_of

METHOD = "free_application"
APPLY_TO = ("all", "nv1")

ASSUMPTION = (
    "Tự do ứng tuyển: SV nộp hồ sơ cho {scope}; mỗi JD chọn một lần C_j hồ sơ xếp hạng cao nhất "
    "trong số hồ sơ nhận được (thứ tự compareAt của engine), không biết JD khác chọn ai; SV được "
    "nhiều JD chọn giữ JD có NV cao nhất; suất bị bỏ không được lấp lại."
)
SCOPE = {"all": "mọi NV", "nv1": "chỉ NV1"}


def free_application(
    scenario: Scenario, rank_order: dict[str, list[str]], apply_to: str = "all"
) -> Outcome:
    if apply_to not in APPLY_TO:
        raise ValueError(f"apply_to must be one of {APPLY_TO}")
    preferences = preferences_of(scenario)
    capacity = capacity_of(scenario)
    applied = {
        student: set(jds if apply_to == "all" else jds[:1]) for student, jds in preferences.items()
    }

    received = dict.fromkeys(capacity, 0)
    picked_by: dict[str, list[str]] = {}
    for jd, ranked in rank_order.items():
        applicants = [student for student in ranked if jd in applied[student]]
        received[jd] = len(applicants)
        for student in applicants[: capacity[jd]]:
            picked_by.setdefault(student, []).append(jd)

    assignment = {
        student: min(jds, key=preferences[student].index) for student, jds in picked_by.items()
    }
    return Outcome(
        method=METHOD,
        assignment=assignment,
        received=received,
        info={"apply_to": apply_to, "assumption": ASSUMPTION.format(scope=SCOPE[apply_to])},
    )

"""Global optimum – ILP (PRD › Phương án đối chứng; US-6.4 AC-7; ARCHITECTURE › Allocation Engine).

    max Σ S_final_ij · x_ij − penalty · Σ_j short_j
    s.t. Σ_j x_ij ≤ 1 for each student i,  Σ_i x_ij ≤ C_j for each JD j,
         Σ_i x_ij + short_j ≥ m_j  (soft minimum, only when `min_per_jd` > 0),
    over the preference pairs only.

Solved with OR-Tools CP-SAT, exact for this size, with one worker, a fixed seed and a
deterministic time limit, so the same scenario gives the same solution (AC-7). A solution not
proven optimal is reported with its status.
"""

from dataclasses import asdict, dataclass

from ortools.sat.python import cp_model

from allocsim.baselines.common import Outcome, held_counts
from allocsim.scenario import Scenario, capacity_of, s_final_of

METHOD = "global_optimum"

STATUS = {
    cp_model.OPTIMAL: "OPTIMAL",
    cp_model.FEASIBLE: "FEASIBLE_NOT_PROVEN_OPTIMAL",
    cp_model.UNKNOWN: "TIME_LIMIT_NO_SOLUTION",
    cp_model.INFEASIBLE: "INFEASIBLE",
    cp_model.MODEL_INVALID: "MODEL_INVALID",
}


@dataclass(frozen=True)
class GlobalOptimumParams:
    # m_j, the same for every JD; 0 turns the soft minimum off (default).
    min_per_jd: int = 0
    # Cost of one dossier short of m_j, in S_final ×100 (10 000 = one perfect score).
    shortfall_penalty_x100: int = 10_000
    # CP-SAT deterministic time units: the limit does not depend on the machine's speed.
    max_deterministic_time: float = 60.0
    random_seed: int = 0


def global_optimum(scenario: Scenario, params: GlobalOptimumParams | None = None) -> Outcome:
    params = params or GlobalOptimumParams()
    capacity = capacity_of(scenario)
    scores = s_final_of(scenario)

    model = cp_model.CpModel()
    x = {pair: model.new_bool_var(f"x_{pair[0]}_{pair[1]}") for pair in scores}
    per_student: dict[str, list] = {}
    per_jd: dict[str, list] = {jd: [] for jd in capacity}
    for (student, jd), var in x.items():
        per_student.setdefault(student, []).append(var)
        per_jd[jd].append(var)
    for variables in per_student.values():
        model.add(sum(variables) <= 1)
    objective = sum(score * x[pair] for pair, score in scores.items())
    for jd, variables in per_jd.items():
        model.add(sum(variables) <= capacity[jd])
        if params.min_per_jd > 0:
            short = model.new_int_var(0, params.min_per_jd, f"short_{jd}")
            model.add(sum(variables) + short >= params.min_per_jd)
            objective -= params.shortfall_penalty_x100 * short
    model.maximize(objective)

    solver = cp_model.CpSolver()
    solver.parameters.num_workers = 1
    solver.parameters.random_seed = params.random_seed
    solver.parameters.max_deterministic_time = params.max_deterministic_time
    status = solver.solve(model)

    solved = status in (cp_model.OPTIMAL, cp_model.FEASIBLE)
    assignment = (
        {student: jd for (student, jd), var in x.items() if solver.value(var)} if solved else {}
    )
    return Outcome(
        method=METHOD,
        assignment=assignment,
        received=held_counts(list(capacity), assignment),
        info={
            "params": asdict(params),
            "solver": "OR-Tools CP-SAT",
            "status": STATUS.get(status, solver.status_name(status)),
            "objective_x100": round(solver.objective_value) if solved else None,
            "best_bound_x100": round(solver.best_objective_bound) if solved else None,
            # Wall time is not deterministic: the experiment keeps it out of the metrics.
            "wall_time_s": solver.wall_time,
        },
    )

"""Runs an experiment and writes `simulation/results/<scenario_id>/` (US-6.4 AC-10, AC-11).

    python -m allocsim.experiment [prd-example | skew-sweep | all]

An experiment is one configuration: a fixed scenario file, or generator parameters swept over
skew levels and seeds. For each scenario: DA and the global assignment (US-5.9) through the engine
runner, the three baselines on the engine's rank order, the blocking pairs of every method by
`checkStability`, then `measure`. The engine's total S_final must equal the ILP's optimum.

Every file the run writes depends on the configuration alone, except `run.json` (when it ran,
the engine's git commit, Node and Python versions, timings), so running the same configuration
again gives the same numbers and charts (AC-10).
"""

import argparse
import csv
import io
import json
import platform
import statistics
import subprocess
import sys
from dataclasses import asdict, dataclass, field, replace
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from allocsim import charts
from allocsim import scenario as sc
from allocsim.baselines.common import Outcome, held_counts
from allocsim.baselines.free_application import free_application
from allocsim.baselines.global_optimum import GlobalOptimumParams, global_optimum
from allocsim.baselines.greedy_pairs import greedy_pairs
from allocsim.engine import SIMULATION_DIR, DaRun, NodeEngine, engine_commit
from allocsim.generator import GENERATOR_VERSION, ScenarioParams, generate
from allocsim.metrics import DEFINITIONS, METRICS, measure

RESULTS_DIR = SIMULATION_DIR / "results"
DA = "deferred_acceptance"
GA = "global_assignment"


@dataclass(frozen=True)
class Experiment:
    name: str
    description: str
    # Generator parameters, or None with `scenario_file` for a fixed scenario.
    base: ScenarioParams | None = None
    scenario_file: str | None = None
    skews: tuple[float, ...] = (0.0,)
    seeds: tuple[int, ...] = (1,)
    free_application_apply_to: str = "all"
    global_optimum: GlobalOptimumParams = field(default_factory=GlobalOptimumParams)
    # DA is timed this many times per scenario; run.json keeps every time (best of n, as US-5.1).
    timing_repeat: int = 3


PRESETS = {
    "prd-example": Experiment(
        name="prd-example",
        description="Ví dụ minh họa của PRD › Thuật toán phân bổ: 4 SV, 3 JD, k = 1 (AC-9).",
        scenario_file="scenarios/prd_example.json",
        # The example applies to NV1 only ("tự do ứng tuyển theo NV1"), CONTEXT D70.
        free_application_apply_to="nv1",
    ),
    "skew-sweep": Experiment(
        name="skew-sweep",
        description=(
            "500 SV × 50 JD, 10% JD hot, N_NV = 3, k = 1,5; quét mức lệch NV về JD hot, "
            "5 seed mỗi mức (AC-11)."
        ),
        base=ScenarioParams(students=500, jds=50),
        skews=(0.0, 0.2, 0.4, 0.6, 0.8),
        seeds=(1, 2, 3, 4, 5),
    ),
}


@dataclass(frozen=True)
class Case:
    skew: float
    seed: int
    scenario: sc.Scenario


def config_of(experiment: Experiment) -> dict[str, Any]:
    config: dict[str, Any] = {"experiment": asdict(experiment)}
    if experiment.base is not None:
        config["generator_version"] = GENERATOR_VERSION
    if experiment.scenario_file is not None:
        config["scenario_sha256"] = sc.sha256(sc.load(SIMULATION_DIR / experiment.scenario_file))
    return config


def cases_of(experiment: Experiment) -> list[Case]:
    if experiment.scenario_file is not None:
        return [Case(0.0, 0, sc.load(SIMULATION_DIR / experiment.scenario_file))]
    assert experiment.base is not None
    return [
        Case(skew, seed, generate(replace(experiment.base, skew=skew), seed))
        for skew in experiment.skews
        for seed in experiment.seeds
    ]


def outcomes_of(experiment: Experiment, case: Case, da: DaRun) -> list[Outcome]:
    jds = [jd["id"] for jd in case.scenario["jds"]]
    ga = da.global_assignment_of
    return [
        Outcome(DA, da.assignment, held_counts(jds, da.assignment)),
        free_application(case.scenario, da.rank_order, experiment.free_application_apply_to),
        greedy_pairs(case.scenario, da.rank_order),
        global_optimum(case.scenario, experiment.global_optimum),
        Outcome(GA, ga, held_counts(jds, ga)),
    ]


def cross_check(experiment: Experiment, case: Case, da: DaRun, ilp: dict[str, Any]) -> None:
    """US-5.9 AC-9: the engine's optimum is proved by checkOptimality and equals CP-SAT's."""
    optimality = da.global_assignment["optimality"]
    if not optimality["ok"]:
        raise RuntimeError(f"checkOptimality failed: {optimality['violations'][:3]}")
    # The soft minimum m_j changes the ILP's objective; the engine has none (CONTEXT D77).
    if experiment.global_optimum.min_per_jd == 0 and ilp["status"] == "OPTIMAL":
        engine_total = da.global_assignment["objective_x100"]
        if engine_total != ilp["objective_x100"]:
            raise RuntimeError(
                f"skew {case.skew} seed {case.seed}: the engine's total S_final {engine_total} "
                f"differs from CP-SAT's optimum {ilp['objective_x100']}"
            )


def run(
    experiment: Experiment, results_dir: Path = RESULTS_DIR, engine: NodeEngine | None = None
) -> Path:
    engine = engine or NodeEngine()
    started_at = datetime.now(UTC)
    config = config_of(experiment)
    config_hash = sc.sha256(config)[:12]
    scenario_id = f"{experiment.name}-{config_hash[:8]}"
    out = results_dir / scenario_id

    cases = cases_of(experiment)
    da_runs = engine.allocate([c.scenario for c in cases], repeat=experiment.timing_repeat)
    per_case = []
    for case, da in zip(cases, da_runs, strict=True):
        if not da.stability["ok"]:  # AGENTS › Invariant 9: checkStability after every run
            raise RuntimeError(f"checkStability failed: {da.stability['violations'][:3]}")
        outs = outcomes_of(experiment, case, da)
        cross_check(
            experiment, case, da, next(o for o in outs if o.method == "global_optimum").info
        )
        per_case.append(outs)
    assignments = [{o.method: o.assignment for o in outs} for outs in per_case]
    blocking = engine.blocking_pairs(
        [(c.scenario, a) for c, a in zip(cases, assignments, strict=True)]
    )

    rows = []
    solver = []
    timings = []
    for case, da, outs, counts in zip(cases, da_runs, per_case, blocking, strict=True):
        stats = case.scenario.get("meta", {}).get("stats", {})
        if counts[DA] != len(da.stability["violations"]):
            raise RuntimeError("DA blocking pairs differ between the two checkStability calls")
        for outcome in outs:
            rows.append(
                {
                    "skew": case.skew,
                    "seed": case.seed,
                    "scenario_sha256": sc.sha256(case.scenario),
                    "nv1_hot_share": stats.get("nv1_hot_share"),
                    "method": outcome.method,
                    **measure(case.scenario, outcome, counts[outcome.method]),
                }
            )
        ilp = next(o for o in outs if o.method == "global_optimum").info
        solver.append(
            {"skew": case.skew, "seed": case.seed}
            | {key: ilp[key] for key in ("status", "objective_x100", "best_bound_x100")}
            | {"engine_objective_x100": da.global_assignment["objective_x100"]}
        )
        timings.append(
            {
                "skew": case.skew,
                "seed": case.seed,
                "students": len(case.scenario["students"]),
                "jds": len(case.scenario["jds"]),
                "deferred_acceptance_ms": da.timings_ms["deferred_acceptance"],
                "deferred_acceptance_best_ms": min(da.timings_ms["deferred_acceptance"]),
                "check_stability_ms": da.timings_ms["check_stability"],
                "global_assignment_ms": da.global_assignment["timings_ms"]["global_assignment"],
                "global_assignment_best_ms": min(
                    da.global_assignment["timings_ms"]["global_assignment"]
                ),
                "check_optimality_ms": da.global_assignment["timings_ms"]["check_optimality"],
                "global_optimum_wall_s": ilp["wall_time_s"],
            }
        )

    summary = summarize(rows)
    scenarios = [
        {"skew": c.skew, "seed": c.seed} | c.scenario.get("meta", {}).get("stats", {})
        for c in cases
    ]
    free = next(o for o in per_case[0] if o.method == "free_application").info
    out.mkdir(parents=True, exist_ok=True)
    _write_json(out / "config.json", config | {"config_hash": config_hash})
    _write_json(
        out / "metrics.json",
        {
            "scenario_id": scenario_id,
            "config_hash": config_hash,
            "definitions": DEFINITIONS,
            "free_application_assumption": free["assumption"],
            "scenarios": scenarios,
            "global_optimum": solver,
            "rows": rows,
            "summary": summary,
        },
    )
    _write_csv(out / "metrics.csv", rows)
    _write_csv(out / "summary.csv", summary)
    note = f"trung bình {len(experiment.seeds)} seed" if experiment.base else "một kịch bản cố định"
    chart_files = charts.draw(summary, out / "charts", scenario_id, config_hash, note)
    (out / "report.md").write_text(
        report(experiment, scenario_id, config_hash, scenarios, summary, solver, free, chart_files),
        encoding="utf-8",
        newline="\n",
    )
    _write_json(
        out / "run.json",
        {
            "started_at": started_at.isoformat(timespec="seconds"),
            "finished_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "engine": engine_commit(),
            "node": _node_version(),
            "python": platform.python_version(),
            "timings": timings,
        },
    )
    return out


def summarize(rows: list[dict]) -> list[dict]:
    """Mean of each metric over the seeds of a (skew, method)."""
    groups: dict[tuple[float, str], list[dict]] = {}
    for row in rows:
        groups.setdefault((row["skew"], row["method"]), []).append(row)
    summary = []
    for (skew, method), group in groups.items():
        entry = {"skew": skew, "method": method, "runs": len(group)}
        shares = [r["nv1_hot_share"] for r in group if r["nv1_hot_share"] is not None]
        entry["nv1_hot_share"] = round(statistics.fmean(shares), 4) if shares else None
        for metric in METRICS:
            entry[metric] = round(statistics.fmean(r[metric] for r in group), 6)
        summary.append(entry)
    return summary


def report(
    experiment, scenario_id, config_hash, scenarios, summary, solver, free, chart_files
) -> str:
    lines = [
        f"# {scenario_id}",
        "",
        experiment.description,
        "",
        f"- Hash cấu hình: `{config_hash}` (tham số đầy đủ ở `config.json`)",
    ]
    if experiment.base is not None:
        lines += [
            f"- Bộ sinh dữ liệu: `{GENERATOR_VERSION}`; seed: {list(experiment.seeds)}",
            f"- Tham số kịch bản: `{json.dumps(asdict(experiment.base), ensure_ascii=False)}`",
        ]
    else:
        lines.append(f"- Kịch bản cố định: `{experiment.scenario_file}`")
    lines += [
        f"- Tối ưu toàn cục: `{json.dumps(asdict(experiment.global_optimum))}`",
        "- Commit của engine, thời gian chạy: `run.json`",
        "",
        "## Giả định mô hình hóa",
        "",
        f"- {free['assumption']}",
        "- Deferred Acceptance, tối ưu toàn cục (engine), thứ tự xếp hạng tại mỗi JD và số cặp "
        "bất ổn định lấy từ engine của `apps/api/src/modules/allocation/domain/` qua "
        "`engine_runner/run_da.mjs`.",
        "- Tối ưu toàn cục (engine) là thuật toán GĐ7 của đợt chọn `GLOBAL_OPTIMIZATION` (US-5.9): "
        "kết quả qua `checkOptimality`, tổng S_final bằng tối ưu của ILP ở mọi kịch bản (lệch thì "
        "thực nghiệm dừng). Hai phương án có thể khác cặp khi nhiều lời giải cùng tổng.",
        "",
    ]
    if experiment.base is not None:
        lines += [
            "## Nguyện vọng thực tế theo mức lệch",
            "",
            "| skew | seed | NV1 vào JD hot | NV1 nhiều nhất / ít nhất một JD "
            "| Σ chỉ tiêu | Σ C_j |",
            "|---|---|---|---|---|---|",
        ]
        lines += [
            f"| {s['skew']} | {s['seed']} | {s['nv1_hot_share']:.1%} | "
            f"{s['nv1_max_per_jd']} / {s['nv1_min_per_jd']} | {s['total_quota']} | "
            f"{s['total_capacity']} |"
            for s in scenarios
        ]
        lines.append("")
    lines += ["## Kết quả", ""]
    header = ["skew", "phương án", *METRICS]
    lines += ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    for row in summary:
        cells = [str(row["skew"]), charts.LABELS[row["method"]]]
        cells += [charts.format_value(metric, row[metric]) for metric in METRICS]
        lines.append("| " + " | ".join(cells) + " |")
    not_optimal = [s for s in solver if s["status"] != "OPTIMAL"]
    lines += [
        "",
        "Trạng thái bộ giải của tối ưu toàn cục: "
        + (
            "mọi kịch bản `OPTIMAL`."
            if not not_optimal
            else "**có lời giải không tối ưu**: "
            + ", ".join(f"skew {s['skew']} seed {s['seed']}: {s['status']}" for s in not_optimal)
        ),
        "",
        "## Định nghĩa chỉ số",
        "",
        *[f"- `{name}`: {text}" for name, text in DEFINITIONS.items()],
        "",
        "## Biểu đồ",
        "",
        *[f"- [{name}](charts/{name})" for name in chart_files],
        "",
    ]
    return "\n".join(lines)


def _write_json(path: Path, value: Any) -> None:
    path.write_bytes(sc.canonical_bytes(value))


def _write_csv(path: Path, rows: list[dict]) -> None:
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    path.write_bytes(buffer.getvalue().encode("utf-8"))


def _node_version() -> str | None:
    try:
        done = subprocess.run(["node", "--version"], capture_output=True, text=True, check=False)
    except FileNotFoundError:
        return None
    return done.stdout.strip() or None


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("experiment", choices=[*PRESETS, "all"])
    parser.add_argument("--results-dir", type=Path, default=RESULTS_DIR)
    args = parser.parse_args(argv)
    names = list(PRESETS) if args.experiment == "all" else [args.experiment]
    for name in names:
        out = run(PRESETS[name], args.results_dir)
        print(f"{name}: {out}")


if __name__ == "__main__":
    sys.exit(main())

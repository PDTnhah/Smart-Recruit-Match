"""Python side of the engine runner (US-6.4 AC-3, AC-4, AC-8; AD-7; US-5.9).

Deferred Acceptance, the global assignment, the tie-break rules, `checkStability` and
`checkOptimality` exist once, in TypeScript
(`apps/api/src/modules/allocation/domain/`). The simulation runs that code through
`engine_runner/run_da.mjs` on the build of apps/api, as the evaluation of US-6.3 does with
`domain_bridge.mjs`. One Node process serves a whole batch of requests.
"""

import json
import subprocess
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from allocsim.scenario import Scenario

SIMULATION_DIR = Path(__file__).resolve().parents[1]
REPO_DIR = SIMULATION_DIR.parent
RUNNER = SIMULATION_DIR / "engine_runner" / "run_da.mjs"
ENGINE_SOURCE = "apps/api/src/modules/allocation/domain"
BUILD_HINT = "run `pnpm --filter @srm/api build` first"


class EngineError(RuntimeError):
    pass


@dataclass(frozen=True)
class DaRun:
    """What the engine gave for one scenario."""

    capacity: dict[str, int]
    held: dict[str, list[str]]
    unassigned: list[str]
    # Every student who listed the JD, best first by the engine's compareAt (AC-4).
    rank_order: dict[str, list[str]]
    stability: dict[str, Any]
    timings_ms: dict[str, Any]
    # The global assignment on the same input: held, unassigned, objective_x100, optimality,
    # timings_ms.
    global_assignment: dict[str, Any]

    @property
    def assignment(self) -> dict[str, str]:
        return {student: jd for jd, students in self.held.items() for student in students}

    @property
    def global_assignment_of(self) -> dict[str, str]:
        held = self.global_assignment["held"]
        return {student: jd for jd, students in held.items() for student in students}


class NodeEngine:
    def __init__(self, node: str = "node", timeout: float = 600.0) -> None:
        self._node = node
        self._timeout = timeout

    def allocate(self, scenarios: Sequence[Scenario], repeat: int = 1) -> list[DaRun]:
        """DA, the global assignment and the rank order at each JD; `repeat` > 1 times both
        engines that many times (best of n)."""
        requests = [{"op": "allocate", "scenario": s, "repeat": repeat} for s in scenarios]
        return [DaRun(**result) for result in self._run(requests)]

    def blocking_pairs(
        self, checks: Sequence[tuple[Scenario, Mapping[str, Mapping[str, str]]]]
    ) -> list[dict[str, int]]:
        """Blocking pairs of each method's assignment by `checkStability`, one dict per scenario.
        Any other violation (over capacity, a JD outside the student's NVs, two JDs) is a bug in
        the method, so it raises."""
        requests = [
            {"op": "check", "scenario": scenario, "assignments": dict(assignments)}
            for scenario, assignments in checks
        ]
        counts = []
        for reports in self._run(requests):
            per_method = {}
            for method, report in reports.items():
                kinds = {v["type"] for v in report["violations"]}
                if kinds - {"BLOCKING_PAIR"}:
                    raise EngineError(f"{method} breaks a hard rule: {sorted(kinds)}")
                per_method[method] = len(report["violations"])
            counts.append(per_method)
        return counts

    def _run(self, requests: list[dict[str, Any]]) -> list[Any]:
        if not requests:
            return []
        try:
            done = subprocess.run(
                [self._node, str(RUNNER)],
                input=json.dumps({"requests": requests}),
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=self._timeout,
                check=False,
            )
        except FileNotFoundError:
            raise EngineError("node is not installed, or not on PATH") from None
        if done.returncode != 0:
            raise EngineError(f"engine runner failed ({BUILD_HINT}):\n{done.stderr[-2000:]}")
        return json.loads(done.stdout)


def engine_commit() -> dict[str, Any]:
    """The git commit the engine source is at, and whether that source has local changes (AC-10)."""

    def git(*args: str) -> str:
        done = subprocess.run(
            ["git", "-C", str(REPO_DIR), *args], capture_output=True, text=True, check=False
        )
        return done.stdout.strip() if done.returncode == 0 else ""

    return {
        "commit": git("rev-parse", "HEAD") or None,
        "engine_last_change": git("log", "-1", "--format=%H", "--", ENGINE_SOURCE) or None,
        "engine_dirty": bool(git("status", "--porcelain", "--", ENGINE_SOURCE)),
    }

"""Runs the AI evaluations (US-6.3, FR-35). Run by hand from ai-service/:

    # a real run: needs --live, the key of LLM_PROVIDER, and no CI variable (AC-9)
    python -m evals.run --live --agents cv_parser,jd_analyzer,matching,grader,questions
    # the same figures again, no API: replays the recording of an earlier run (AC-10)
    python -m evals.run --replay <run_id>

Each run writes `evals/reports/<run_id>/`: `report.json`, `summary.md`, and for a real run
`recording/`, the replies of the provider, which a replay reads instead of calling the API. Run
the evaluation again whenever a prompt version or the model changes, and compare the figures
before using the new one (ARCHITECTURE › Quản lý prompt). Results only inform the next campaign:
nothing here changes weights, prompts or the running system (PRD › Vòng phản hồi, AC-12).
"""

import argparse
import asyncio
import os
import re
import subprocess
import sys
import traceback
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.agents.matching.evidence import EVIDENCE_MATCH_MIN_SCORE

from .dataset import Dataset, DatasetError, load_dataset
from .domain_bridge import DomainBridge, NodeDomainBridge
from .extraction import evaluate_cv_parser, evaluate_jd_analyzer
from .grader import check_essay_items, evaluate_grader
from .matching import DEFAULT_KS, check_matching_items, evaluate_matching, us32_evidence_cases
from .questions import evaluate_questions
from .report import RECORDING_DIR, read_report, write_report
from .runtime import LiveModeRefused, Runtime, build_live, build_replay
from .support import skill_normalizer

HERE = Path(__file__).resolve().parent
DEFAULT_DATA = HERE / "data"
DEFAULT_OUT = HERE / "reports"
KIND_OF_AGENT = {
    "cv_parser": "cv",
    "jd_analyzer": "jd",
    "matching": "cv_jd_ranking",
    "grader": "essay",
    "questions": "question_review",
}
AGENTS = tuple(KIND_OF_AGENT)
BRIDGE_AGENTS = frozenset({"matching", "grader"})
"""Agents whose evaluation runs TypeScript code through the bridge."""
RUN_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$")


def new_run_id(now: datetime) -> str:
    return f"{now:%Y%m%dT%H%M%SZ}"


def git_state() -> dict[str, Any]:
    def git(*arguments: str) -> str:
        done = subprocess.run(
            ["git", *arguments], capture_output=True, text=True, cwd=HERE, check=False
        )
        return done.stdout.strip() if done.returncode == 0 else ""

    return {
        "commit": git("rev-parse", "HEAD") or "unknown",
        "dirty": bool(git("status", "--porcelain")),
    }


async def run_evaluations(
    *,
    dataset: Dataset,
    runtime: Runtime,
    bridge: DomainBridge,
    agents: Sequence[str],
    ks: Sequence[int],
    into: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """The `metrics` of a report, one entry per agent, filled into `into` as each agent ends."""
    skills = skill_normalizer(dataset.catalogue())
    metrics: dict[str, Any] = {} if into is None else into
    for agent in agents:
        if not dataset.of_kind(KIND_OF_AGENT[agent]):  # type: ignore[arg-type]
            metrics[agent] = {"skipped": f"no {KIND_OF_AGENT[agent]} items in the dataset"}
            continue
        common = {"llm": runtime.llm, "prompts": runtime.prompts}
        if agent == "cv_parser":
            metrics[agent] = await evaluate_cv_parser(dataset, skills=skills, **common)
        elif agent == "jd_analyzer":
            metrics[agent] = await evaluate_jd_analyzer(dataset, skills=skills, **common)
        elif agent == "matching":
            metrics[agent] = await evaluate_matching(
                dataset, bridge=bridge, ks=ks, extra_evidence=us32_evidence_cases(), **common
            )
        elif agent == "grader":
            metrics[agent] = await evaluate_grader(dataset, bridge=bridge, **common)
        else:
            metrics[agent] = evaluate_questions(dataset)
    return metrics


def build_report(
    *,
    run_id: str,
    runtime: Runtime,
    dataset: Dataset,
    metrics: Mapping[str, Any],
    agents: Sequence[str],
    ks: Sequence[int],
    prompt_versions: Mapping[str, str],
    replay_of: str | None,
    now: datetime,
    error: str | None = None,
) -> dict[str, Any]:
    return {
        "run_id": run_id,
        "mode": runtime.mode,
        "replay_of": replay_of,
        "error": error,
        "created_at": now.isoformat(),
        "git": git_state(),
        "dataset_version": dataset.version,
        "params": {
            "agents": list(agents),
            "ks": list(ks),
            "evidence_threshold": EVIDENCE_MATCH_MIN_SCORE,
            "prompt_versions": dict(prompt_versions),
            "provider": runtime.provider,
            "model": runtime.model,
        },
        "llm": runtime.calls.summary(),
        "metrics": metrics,
    }


def parse(arguments: Sequence[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--live", action="store_true", help="call the real API (manual only)")
    mode.add_argument("--replay", metavar="RUN_ID", help="replay the recording of a run")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="dataset directory")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="reports directory")
    parser.add_argument("--agents", default=",".join(AGENTS), help=f"any of {', '.join(AGENTS)}")
    parser.add_argument("--k", default=",".join(map(str, DEFAULT_KS)), help="NDCG cut-offs")
    parser.add_argument("--model", help="model to measure (live; the system's own is unchanged)")
    parser.add_argument("--prompt-version", action="append", default=[], metavar="AGENT=VERSION")
    return parser.parse_args(arguments)


def main(arguments: Sequence[str] | None = None, environ: Mapping[str, str] = os.environ) -> int:
    options = parse(arguments)
    now = datetime.now(UTC)
    agents = [name for name in options.agents.split(",") if name]
    unknown = sorted(set(agents) - set(AGENTS))
    if unknown:
        print(f"unknown agents: {', '.join(unknown)}", file=sys.stderr)
        return 2
    try:
        ks = [int(value) for value in options.k.split(",")]
    except ValueError:
        ks = []
    if not ks or min(ks) < 1:
        print(f"--k needs whole numbers of at least 1, got {options.k!r}", file=sys.stderr)
        return 2
    malformed = [item for item in options.prompt_version if "=" not in item]
    if malformed:
        print(f"--prompt-version needs AGENT=VERSION, got {malformed}", file=sys.stderr)
        return 2
    overrides = dict(item.split("=", 1) for item in options.prompt_version)

    # Everything that can fail is checked before the first call, which a live run pays for.
    try:
        if options.live:
            run_id = new_run_id(now)
            directory = options.out / run_id
            runtime = build_live(
                directory / RECORDING_DIR,
                environ=environ,
                prompt_versions=overrides,
                model=options.model,
            )
            replay_of = None
        else:
            if not RUN_ID.match(options.replay):
                print(f"not a run id: {options.replay!r}", file=sys.stderr)
                return 2
            earlier = read_report(options.out / options.replay)
            params = earlier["params"]
            agents, ks, overrides = params["agents"], params["ks"], params["prompt_versions"]
            run_id = f"{new_run_id(now)}-replay"
            directory = options.out / run_id
            runtime = build_replay(
                options.out / options.replay / RECORDING_DIR, prompt_versions=overrides
            )
            replay_of = options.replay
        dataset = load_dataset(options.data)
        if replay_of and earlier["dataset_version"] != dataset.version:
            raise DatasetError(
                f"the recording was made on dataset {earlier['dataset_version']!r}, "
                f"this is {dataset.version!r}"
            )
        if "matching" in agents:
            check_matching_items(dataset)
        if "grader" in agents:
            check_essay_items(dataset)
        bridge = NodeDomainBridge()
        if BRIDGE_AGENTS & set(agents):
            bridge.rules_version()  # node is there and apps/api is built
    except (LiveModeRefused, DatasetError, FileNotFoundError, RuntimeError, ValueError) as error:
        print(f"refused: {error}", file=sys.stderr)
        return 1

    metrics: dict[str, Any] = {}
    error = None
    try:
        asyncio.run(
            run_evaluations(
                dataset=dataset, runtime=runtime, bridge=bridge, agents=agents, ks=ks, into=metrics
            )
        )
    except Exception as failure:
        # Still write the report: its params make the paid recording replayable.
        traceback.print_exc()
        error = f"{type(failure).__name__}: {failure}"
    report = build_report(
        run_id=run_id,
        runtime=runtime,
        dataset=dataset,
        metrics=metrics,
        agents=agents,
        ks=ks,
        prompt_versions=runtime.prompt_versions,
        replay_of=replay_of,
        now=now,
        error=error,
    )
    write_report(directory, report)
    print(f"report: {directory}")
    if error:
        print(f"failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

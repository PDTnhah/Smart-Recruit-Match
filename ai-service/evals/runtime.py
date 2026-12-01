"""The LLM stack of an evaluation run, in two modes (US-6.3 AC-8, AC-9, AC-10).

- `live`: the real provider of LLM_PROVIDER, through the same StructuredLLMClient the worker uses
  (refusal check, schema retries, cost), wrapped by RecordingProvider so the run can be replayed.
  Refused when the CI variable is set, and without the explicit `--live` flag the runner never
  gets here.
- `replay`: FixtureProvider over the recording of an earlier run; no key, no network.

Every attempt lands in `CollectingCalls`, so the report can total tokens, cost and refusals from
the same `usage` the worker logs. The full request and reply of an attempt are dropped: they hold
CV text, and the recording already keeps what a replay needs.
"""

import os
from collections import Counter
from collections.abc import Mapping
from dataclasses import dataclass, field
from decimal import Decimal
from pathlib import Path
from typing import Any

from app.llm.client import LLMClient
from app.llm.factory import build_provider
from app.llm.providers.fixture_provider import FixtureProvider
from app.llm.providers.recording_provider import RecordingProvider
from app.llm.recorder import CallRecord, CallRecorder
from app.llm.settings import LlmSettings, load_llm_settings
from app.llm.structured import StructuredLLMClient
from app.llm.types import Outcome, Usage
from app.llm.usage import DEFAULT_PRICES
from app.prompts.files import load_active, load_manifest
from app.prompts.registry import PromptRegistry

LIVE = "live"
REPLAY = "replay"
FIXTURE_MODEL = "replay"
MAX_OUTPUT_TOKENS = 16_000


class LiveModeRefused(Exception):
    """The real API must not be called from here."""


def ensure_live_allowed(environ: Mapping[str, str] = os.environ) -> None:
    """AC-9: a real run is manual. Any value of CI refuses it, even a CI job holding a key."""
    if environ.get("CI"):
        raise LiveModeRefused("live mode is refused when CI is set: evaluations run by hand")


class DiscardedObjects:
    """The llm-logs files of an evaluation run are not kept (see the module docstring)."""

    async def put_json(self, key: str, document: dict[str, Any]) -> None:
        return None


class CollectingCalls:
    """Every attempt of the run as the CallRecord LLMClient wrote for it."""

    def __init__(self) -> None:
        self.records: list[CallRecord] = []

    async def insert(self, record: CallRecord) -> None:
        self.records.append(record)

    def summary(self) -> dict[str, Any]:
        usage = Usage()
        cost = Decimal(0)
        unpriced = 0
        outcomes: Counter[str] = Counter()
        by_agent: dict[str, dict[str, Any]] = {}
        for record in self.records:
            usage += record.usage
            outcomes[str(record.outcome)] += 1
            if record.cost_usd is None:
                unpriced += 1
            else:
                cost += record.cost_usd
            agent = by_agent.setdefault(
                record.agent,
                {
                    "prompt_versions": set(),
                    "models": set(),
                    "efforts": set(),
                    "calls": 0,
                    "refused": 0,
                },
            )
            agent["prompt_versions"].add(record.prompt_version)
            agent["models"].add(record.model)
            agent["efforts"].add(record.effort)
            agent["calls"] += 1
            agent["refused"] += record.outcome == Outcome.REFUSED
        return {
            "calls": len(self.records),
            "outcomes": dict(sorted(outcomes.items())),
            "tokens": {
                "input": usage.input_tokens,
                "cache_read": usage.cache_read_tokens,
                "cache_write": usage.cache_write_tokens,
                "output": usage.output_tokens,
                "total": usage.total_tokens,
            },
            "cost_usd": str(cost),
            "calls_without_price": unpriced,
            "agents": {
                name: {
                    key: sorted(value) if isinstance(value, set) else value
                    for key, value in info.items()
                }
                for name, info in sorted(by_agent.items())
            },
        }


@dataclass
class Runtime:
    mode: str
    llm: LLMClient
    calls: CollectingCalls
    prompts: PromptRegistry
    provider: str
    model: str
    settings: LlmSettings | None = None
    notes: dict[str, Any] = field(default_factory=dict)
    prompt_versions: dict[str, str] = field(default_factory=dict)
    """The version of every agent the run used, so a replay renders the same prompts even after
    active.json or LLM_PROMPT_VERSIONS changed."""


def build_prompts(overrides: Mapping[str, str] | None = None) -> PromptRegistry:
    """Released prompts only; `overrides` picks a version per agent, e.g. {"grader": "grader/v2"}.
    The evaluation never edits a prompt file (AC-12): it reads the ones the repository has."""
    return PromptRegistry(active={**load_active(), **(overrides or {})}, manifest=load_manifest())


def resolve_prompt_versions(overrides: Mapping[str, str]) -> dict[str, str]:
    """active.json, then `overrides`; each override must be a released version of its own agent.
    Checked before any call, so a typo does not stop a paid run halfway."""
    manifest = load_manifest()
    for agent, version in overrides.items():
        if not version.startswith(f"{agent}/v") or version not in manifest:
            raise ValueError(
                f"{agent}={version}: not a released version of {agent} (app/prompts/manifest.json)"
            )
    return {**load_active(), **overrides}


def build_live(
    record_dir: Path,
    *,
    environ: Mapping[str, str] = os.environ,
    prompt_versions: Mapping[str, str] | None = None,
    model: str | None = None,
) -> Runtime:
    ensure_live_allowed(environ)
    settings = load_llm_settings(environ)
    if model:
        settings = settings.model_copy(update={"model": model})
    versions = resolve_prompt_versions({**settings.prompt_versions, **(prompt_versions or {})})
    provider = RecordingProvider(build_provider(settings), record_dir)
    calls = CollectingCalls()
    llm = StructuredLLMClient(
        provider,
        CallRecorder(DiscardedObjects(), calls),
        pricing=settings.pricing,
        max_output_tokens=settings.max_output_tokens,
    )
    return Runtime(
        mode=LIVE,
        llm=llm,
        calls=calls,
        prompts=build_prompts(versions),
        provider=str(provider.name),
        model=settings.model,
        settings=settings,
        prompt_versions=versions,
    )


def build_replay(record_dir: Path, *, prompt_versions: Mapping[str, str] | None = None) -> Runtime:
    if not record_dir.is_dir():
        raise FileNotFoundError(f"{record_dir}: only a live run has a recording to replay")
    versions = resolve_prompt_versions(prompt_versions or {})
    provider = FixtureProvider(record_dir, FIXTURE_MODEL)
    calls = CollectingCalls()
    llm = StructuredLLMClient(
        provider,
        CallRecorder(DiscardedObjects(), calls),
        pricing=DEFAULT_PRICES,
        max_output_tokens=MAX_OUTPUT_TOKENS,
    )
    return Runtime(
        mode=REPLAY,
        llm=llm,
        calls=calls,
        prompts=build_prompts(versions),
        provider=str(provider.name),
        model=FIXTURE_MODEL,
        prompt_versions=versions,
    )

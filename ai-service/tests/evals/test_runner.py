"""US-6.3 AC-8, AC-9, AC-10: the runner, its report, the CI guard and record / replay."""

import ast
import asyncio
import json
import shutil
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from evals_support import EVALS_DATA, MODEL, FakeBridge, agent_script

from app.consumers.errors import NeedsHumanReview
from app.llm.effort import EFFORT_BY_AGENT
from app.llm.providers.fixture_provider import FixtureMissingError, FixtureProvider
from app.llm.providers.recording_provider import RecordingProvider
from app.llm.recorder import CallRecorder
from app.llm.structured import StructuredLLMClient
from app.llm.types import (
    LLMRequest,
    Provider,
    ProviderCallError,
    ProviderResponse,
    StopReason,
    Usage,
)
from app.llm.usage import DEFAULT_PRICES, ModelPrice
from app.prompts.files import load_active
from evals import run as runner
from evals.common import Failures
from evals.dataset import load_dataset
from evals.domain_bridge import BridgeError
from evals.report import RECORDING_DIR, read_report, write_report
from evals.runtime import (
    LIVE,
    CollectingCalls,
    DiscardedObjects,
    LiveModeRefused,
    Runtime,
    build_live,
    build_prompts,
    build_replay,
    resolve_prompt_versions,
)

pytestmark = pytest.mark.anyio

NOW = datetime(2026, 12, 8, 9, 0, tzinfo=UTC)
USAGE = Usage(input_tokens=1000, output_tokens=200)
AGENTS = ["cv_parser", "jd_analyzer", "matching", "grader", "questions"]


class ScriptedProvider:
    """A provider of the evaluation tests: it answers like the scripted model, and counts calls."""

    name = Provider.ANTHROPIC
    model = MODEL

    def __init__(self) -> None:
        self.calls = 0

    def build_params(self, request: LLMRequest) -> dict[str, Any]:
        return {"agent": request.agent, "user": request.user, "effort": request.effort}

    async def send(self, params: dict[str, Any], documents=()) -> ProviderResponse:
        self.calls += 1
        prompt = _Prompt(params["user"], params["agent"])
        reply = agent_script(prompt)  # type: ignore[arg-type]
        if isinstance(reply, NeedsHumanReview):
            return ProviderResponse(
                stop_reason=StopReason.REFUSAL, text=None, model=MODEL, usage=USAGE
            )
        return ProviderResponse(
            stop_reason=StopReason.END_TURN,
            text=json.dumps(reply, ensure_ascii=False),
            model=MODEL,
            usage=USAGE,
        )


class _Prompt:
    """What the scripts of evals_support read of a prompt."""

    def __init__(self, user: str, agent: str) -> None:
        self.user, self.agent = user, agent


def live_runtime(directory: Path, provider: ScriptedProvider) -> Runtime:
    """The live stack of build_live around a scripted provider instead of a real one."""
    calls = CollectingCalls()
    llm = StructuredLLMClient(
        RecordingProvider(provider, directory / RECORDING_DIR),
        CallRecorder(DiscardedObjects(), calls),
        pricing={**DEFAULT_PRICES, MODEL: ModelPrice(input=4, output=20, cache_read=0.2)},
        max_output_tokens=16_000,
    )
    return Runtime(LIVE, llm, calls, build_prompts(), str(provider.name), MODEL)


async def do_run(directory: Path, runtime: Runtime, run_id: str, replay_of: str | None = None):
    dataset = load_dataset(EVALS_DATA)
    metrics = await runner.run_evaluations(
        dataset=dataset, runtime=runtime, bridge=FakeBridge(), agents=AGENTS, ks=[3, 5]
    )
    report = runner.build_report(
        run_id=run_id,
        runtime=runtime,
        dataset=dataset,
        metrics=metrics,
        agents=AGENTS,
        ks=[3, 5],
        prompt_versions={},
        replay_of=replay_of,
        now=NOW,
    )
    write_report(directory, report)
    return report


async def test_report_contains_model_prompt_version_dataset_version(tmp_path):
    provider = ScriptedProvider()
    report = await do_run(tmp_path / "r1", live_runtime(tmp_path / "r1", provider), "r1")

    assert report["dataset_version"] == "sample-synthetic.2"
    assert report["params"]["ks"] == [3, 5]
    assert report["params"]["evidence_threshold"] == 85
    assert report["git"]["commit"]
    assert report["created_at"] == NOW.isoformat()
    agents = report["llm"]["agents"]
    assert set(agents) == {"cv_parser", "jd_analyzer", "matching", "grader"}
    for name, info in agents.items():
        assert info["models"] == [MODEL]
        assert info["prompt_versions"] == [build_prompts().active_version(name)]
        assert info["efforts"] and info["calls"] > 0
    # Tokens and cost come from the usage LLMClient returns.
    assert report["llm"]["tokens"]["input"] == 1000 * report["llm"]["calls"]
    assert float(report["llm"]["cost_usd"]) > 0
    summary = (tmp_path / "r1" / "summary.md").read_text(encoding="utf-8")
    assert "sample-synthetic.2" in summary
    assert "claude-opus-5-5" not in summary  # the model of the run, not the system's default
    assert MODEL in summary


async def test_refusal_counted_not_fatal(tmp_path):
    """The scripted Grader refuses one pass: the run finishes and the report counts it."""
    report = await do_run(tmp_path / "r1", live_runtime(tmp_path / "r1", ScriptedProvider()), "r1")
    assert report["metrics"]["grader"]["failures"]["refused"] == 1
    assert report["llm"]["agents"]["grader"]["refused"] == 1
    assert report["llm"]["outcomes"]["REFUSED"] == 1
    assert report["metrics"]["grader"]["overall"]["compared"] == 4  # the other answers still count


async def test_replay_reproduces_recorded_metrics_without_api(tmp_path):
    provider = ScriptedProvider()
    first = await do_run(tmp_path / "r1", live_runtime(tmp_path / "r1", provider), "r1")
    calls_when_recorded = provider.calls
    assert calls_when_recorded > 0

    again = await do_run(
        tmp_path / "r2", build_replay(tmp_path / "r1" / RECORDING_DIR), "r2", replay_of="r1"
    )
    assert again["metrics"] == first["metrics"]
    assert again["mode"] == "replay"
    assert again["llm"]["tokens"] == first["llm"]["tokens"]
    assert provider.calls == calls_when_recorded  # nothing reached the provider


def test_live_mode_refused_when_ci_set(tmp_path):
    with pytest.raises(LiveModeRefused):
        build_live(tmp_path, environ={"CI": "true", "ANTHROPIC_API_KEY": "key"})


def test_live_main_exits_without_a_report_when_ci_set(tmp_path, capsys):
    environ = {"CI": "1", "LLM_PROVIDER": "anthropic", "ANTHROPIC_API_KEY": "key"}
    code = runner.main(["--live", "--out", str(tmp_path / "out")], environ=environ)
    assert code == 1
    assert "CI" in capsys.readouterr().err
    assert not (tmp_path / "out").exists()


def test_live_main_needs_the_key_of_the_provider(tmp_path, capsys):
    code = runner.main(
        ["--live", "--out", str(tmp_path / "out")], environ={"LLM_PROVIDER": "anthropic"}
    )
    assert code == 1
    assert "ANTHROPIC_API_KEY" in capsys.readouterr().err


def test_a_run_needs_an_explicit_mode():
    with pytest.raises(SystemExit):
        runner.parse([])


def test_replay_main_reads_the_recorded_run_and_writes_a_new_one(tmp_path, monkeypatch):
    out = tmp_path / "out"
    asyncio.run(do_run(out / "r1", live_runtime(out / "r1", ScriptedProvider()), "r1"))

    monkeypatch.setattr(runner, "NodeDomainBridge", FakeBridge)
    code = runner.main(["--replay", "r1", "--data", str(EVALS_DATA), "--out", str(out)])

    assert code == 0
    [replayed] = [d for d in out.iterdir() if d.name.endswith("-replay")]
    assert read_report(replayed)["replay_of"] == "r1"
    assert read_report(replayed)["metrics"] == read_report(out / "r1")["metrics"]
    # Every agent's version is kept, not only the overrides of the command line.
    assert read_report(replayed)["params"]["prompt_versions"] == load_active()


def test_ac8_prompt_overrides_are_released_versions_of_their_agent():
    assert resolve_prompt_versions({}) == load_active()
    with pytest.raises(ValueError, match="grader=grader/v99"):
        resolve_prompt_versions({"grader": "grader/v99"})
    with pytest.raises(ValueError, match="not a released version of grader"):
        resolve_prompt_versions({"grader": "matching/v1"})


@pytest.mark.parametrize("arguments", [["--k", "0"], ["--k", "x"], ["--prompt-version", "grader"]])
def test_bad_arguments_stop_before_anything_runs(tmp_path, arguments):
    assert runner.main(["--replay", "r1", "--out", str(tmp_path), *arguments]) == 2


def test_ac10_a_run_without_recording_cannot_be_replayed(tmp_path, capsys):
    out = tmp_path / "out"
    asyncio.run(do_run(out / "r1", live_runtime(out / "r1", ScriptedProvider()), "r1"))
    shutil.rmtree(out / "r1" / RECORDING_DIR)  # a replay run has no recording of its own
    code = runner.main(["--replay", "r1", "--data", str(EVALS_DATA), "--out", str(out)])
    assert code == 1
    assert "only a live run" in capsys.readouterr().err


async def test_ac10_a_replay_missing_a_reply_stops_instead_of_counting_failures():
    async def missing():
        raise FixtureMissingError("no recorded reply")

    with pytest.raises(FixtureMissingError):
        await Failures().guard("case", missing())


def test_a_run_failing_halfway_still_writes_a_replayable_report(tmp_path, monkeypatch):
    out = tmp_path / "out"
    asyncio.run(do_run(out / "r1", live_runtime(out / "r1", ScriptedProvider()), "r1"))

    class BreaksOnTheGrader(FakeBridge):
        def needs_human(self, calls):
            raise RuntimeError("bridge broke")

    monkeypatch.setattr(runner, "NodeDomainBridge", BreaksOnTheGrader)
    code = runner.main(["--replay", "r1", "--data", str(EVALS_DATA), "--out", str(out)])

    assert code == 1
    [replayed] = [d for d in out.iterdir() if d.name.endswith("-replay")]
    report = read_report(replayed)
    assert "bridge broke" in report["error"]
    assert {"cv_parser", "jd_analyzer", "matching"} <= set(report["metrics"])
    assert "grader" not in report["metrics"]


def test_a_missing_bridge_refuses_the_run_before_any_call(tmp_path, monkeypatch, capsys):
    out = tmp_path / "out"
    asyncio.run(do_run(out / "r1", live_runtime(out / "r1", ScriptedProvider()), "r1"))

    class NoNode(FakeBridge):
        def rules_version(self):
            raise BridgeError("node is not installed, or not on PATH")

    monkeypatch.setattr(runner, "NodeDomainBridge", NoNode)
    code = runner.main(["--replay", "r1", "--data", str(EVALS_DATA), "--out", str(out)])

    assert code == 1
    assert "node is not installed" in capsys.readouterr().err
    assert not [d for d in out.iterdir() if d.name.endswith("-replay")]


class _ChangingProvider(ScriptedProvider):
    """Answers every call differently, as a real model may."""

    async def send(self, params: dict[str, Any], documents=()) -> ProviderResponse:
        self.calls += 1
        return ProviderResponse(
            stop_reason=StopReason.END_TURN, text=f'{{"n": {self.calls}}}', model=MODEL, usage=USAGE
        )


class _FailingProvider(ScriptedProvider):
    async def send(self, params: dict[str, Any], documents=()) -> ProviderResponse:
        self.calls += 1
        raise ProviderCallError("503 overloaded", retryable=True, status=503)


GRADER_REQUEST = LLMRequest(
    agent="grader",
    prompt_version="grader/v1",
    system="system",
    user="the same answer",
    output_schema={},
    effort=EFFORT_BY_AGENT["grader"],
    max_output_tokens=100,
)


async def test_ac10_an_identical_request_gets_the_recorded_reply_so_a_replay_agrees(tmp_path):
    """Two answers with the same text make the same request: the live run must not score them
    apart when a replay, keyed by the request, cannot."""
    inner = _ChangingProvider()
    recording = RecordingProvider(inner, tmp_path)
    request = GRADER_REQUEST
    first = await recording.send(recording.build_params(request))
    second = await recording.send(recording.build_params(request))

    assert inner.calls == 1
    assert second.text == first.text
    assert second.usage == Usage()  # nothing was paid for
    replay = FixtureProvider(tmp_path)
    for _ in range(2):
        assert (await replay.send(replay.build_params(request))).text == first.text


async def test_ac10_a_failed_call_is_recorded_so_its_replay_fails_the_same_way(tmp_path):
    """A 503 left after the SDK retries counts as a failed case live; a replay must count it too,
    not stop on a reply the recording lacks."""
    inner = _FailingProvider()
    recording = RecordingProvider(inner, tmp_path)
    for provider in (recording, recording, FixtureProvider(tmp_path)):
        with pytest.raises(ProviderCallError, match="503") as caught:
            await provider.send(provider.build_params(GRADER_REQUEST))
        assert (caught.value.retryable, caught.value.status) == (True, 503)
    assert inner.calls == 1  # the identical second request was not sent again


def test_replay_of_an_unknown_run_is_refused(tmp_path, capsys):
    code = runner.main(["--replay", "nope", "--out", str(tmp_path)])
    assert code == 1
    assert "refused" in capsys.readouterr().err


def test_ad10_evals_import_no_provider_sdk_directly():
    """AC-9: every call goes through LLMClient; the SDKs are imported only from app/llm."""
    forbidden = ("anthropic", "google.genai", "google.generativeai", "openai")
    found = []
    for path in sorted((Path(runner.__file__).parent).glob("*.py")):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            names = []
            if isinstance(node, ast.Import):
                names = [alias.name for alias in node.names]
            elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
                names = [node.module]
            found += [
                (path.name, name)
                for name in names
                if any(name == sdk or name.startswith(f"{sdk}.") for sdk in forbidden)
            ]
    assert found == []

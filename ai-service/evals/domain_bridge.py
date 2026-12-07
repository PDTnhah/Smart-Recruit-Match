"""Python side of the TypeScript bridge (US-6.3 AC-4, AC-7; AD-2, CONTEXT D42).

The code verdicts of a pair, S_cv and the rule that sends an essay to a human grader exist once,
in TypeScript. The evaluation runs that code through `domain_bridge.mjs` on the build of apps/api
instead of a second copy in Python, which could drift from the first. One Node process serves a
whole batch of calls.
"""

import json
import subprocess
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any, Protocol

SCRIPT = Path(__file__).with_name("domain_bridge.mjs")
BUILD_HINT = "run `pnpm --filter @srm/api build` first"


class BridgeError(RuntimeError):
    pass


class DomainBridge(Protocol):
    def judge_pairs(
        self, catalogue: Sequence[Mapping[str, Any]], calls: Sequence[Mapping[str, Any]]
    ) -> list[dict[str, Any]]:
        """What `judgePair` gives each pair: {"eligible": bool, "ineligibleReasons": […],
        "criteria": {…MatchCodeCriteria…}, "skillFitX100": n}; the verdicts come either way. A call is
        {profile, student, jd: {requirements, positionGroup}, refDate, weights}; `catalogue` is
        the dataset's skill catalogue, turned into the taxonomy of US-2.7."""
        ...

    def rules_version(self) -> str:
        """The code rules the verdicts rest on (`RULES_VERSION` of the matching module)."""
        ...

    def pair_scv(self, calls: Sequence[Mapping[str, Any]]) -> list[int]:
        """S_cv × 100 of each pair. A call is {pair, requirements, weights} as pairScv takes."""
        ...

    def needs_human(self, calls: Sequence[Mapping[str, Any]]) -> list[list[str]]:
        """The reasons that send an answer to a human grader (empty: the AI score stands).
        A call is {maxPoints, passes}; NEAR_THRESHOLD is out of scope, see domain_bridge.mjs."""
        ...


class NodeDomainBridge:
    def __init__(self, node: str = "node", timeout: float = 120.0) -> None:
        self._node = node
        self._timeout = timeout

    def judge_pairs(
        self, catalogue: Sequence[Mapping[str, Any]], calls: Sequence[Mapping[str, Any]]
    ) -> list[dict[str, Any]]:
        return self._run("judgePair", calls, {"catalogue": list(catalogue)})

    def rules_version(self) -> str:
        [version] = self._run("rulesVersion", [{}])
        return version

    def pair_scv(self, calls: Sequence[Mapping[str, Any]]) -> list[int]:
        return [result["scvX100"] for result in self._run("pairScv", calls)]

    def needs_human(self, calls: Sequence[Mapping[str, Any]]) -> list[list[str]]:
        reasons = []
        for result in self._run("decideNeedsHuman", calls):
            handoffs = result.get("handoffs", [])
            reasons.append(handoffs[0]["reasons"] if handoffs else [])
        return reasons

    def _run(
        self,
        function: str,
        calls: Sequence[Mapping[str, Any]],
        shared: Mapping[str, Any] | None = None,
    ) -> list[Any]:
        if not calls:
            return []
        try:
            done = subprocess.run(
                [self._node, str(SCRIPT)],
                input=json.dumps({"fn": function, "calls": list(calls), "shared": shared or {}}),
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=self._timeout,
                check=False,
            )
        except FileNotFoundError:
            raise BridgeError("node is not installed, or not on PATH") from None
        if done.returncode != 0:
            raise BridgeError(f"{function} failed ({BUILD_HINT}):\n{done.stderr[-2000:]}")
        return json.loads(done.stdout)

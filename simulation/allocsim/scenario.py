"""Scenario files: the one input format of the engine runner and every baseline (US-6.4 AC-1).

A scenario is plain JSON::

    {"format": "srm-allocation-scenario/1", "k": 1.5, "meta": {...},
     "jds": [{"id", "quota", "capacity", "hot"}],
     "students": [{"id", "code", "gpa", "preferences": [
         {"jd", "s_final", "s_test", "s_cv", "submitted_at"}]}]}

Preferences are in NV order (NV1 first). Scores are integers ×100, GPA is the 4-point GPA ×100 or
null, `submitted_at` is epoch ms (AGENTS › Invariant 9). `capacity` is C_j = ⌈quota × k⌉; the
engine runner checks it against `computeCapacity` of US-5.1.
"""

import hashlib
import json
from pathlib import Path
from typing import Any

FORMAT = "srm-allocation-scenario/1"

Scenario = dict[str, Any]


def canonical_bytes(value: Any) -> bytes:
    """Sorted keys, LF, UTF-8: the same bytes for the same content on every machine (AC-1)."""
    return (json.dumps(value, sort_keys=True, ensure_ascii=False, indent=1) + "\n").encode("utf-8")


def sha256(value: Any) -> str:
    return hashlib.sha256(canonical_bytes(value)).hexdigest()


def write(scenario: Scenario, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(canonical_bytes(scenario))


def load(path: Path) -> Scenario:
    scenario = json.loads(path.read_text(encoding="utf-8"))
    if scenario.get("format") != FORMAT:
        raise ValueError(f"{path}: not a {FORMAT} file")
    return scenario


def preferences_of(scenario: Scenario) -> dict[str, list[str]]:
    """Each student's JDs in NV order."""
    return {s["id"]: [p["jd"] for p in s["preferences"]] for s in scenario["students"]}


def s_final_of(scenario: Scenario) -> dict[tuple[str, str], int]:
    """S_final ×100 of every (student, JD) preference pair."""
    return {
        (s["id"], p["jd"]): p["s_final"] for s in scenario["students"] for p in s["preferences"]
    }


def capacity_of(scenario: Scenario) -> dict[str, int]:
    return {jd["id"]: jd["capacity"] for jd in scenario["jds"]}


def quota_of(scenario: Scenario) -> dict[str, int]:
    return {jd["id"]: jd["quota"] for jd in scenario["jds"]}

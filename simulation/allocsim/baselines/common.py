"""What every allocation method hands to `metrics.measure` (US-6.4 AC-8)."""

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class Outcome:
    method: str
    # Final placement: student → JD. A student missing here has no nomination.
    assignment: dict[str, str]
    # Dossiers each JD's HR receives: every application under free application, the nominations
    # under the other methods.
    received: dict[str, int]
    # Method parameters and solver facts that belong in the report.
    info: dict[str, Any] = field(default_factory=dict)


def held_counts(jds: list[str], assignment: dict[str, str]) -> dict[str, int]:
    counts = dict.fromkeys(jds, 0)
    for jd in assignment.values():
        counts[jd] += 1
    return counts

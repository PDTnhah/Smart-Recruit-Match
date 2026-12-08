"""Pieces every evaluation shares: failure bookkeeping and text normalisation."""

import unicodedata
from collections.abc import Awaitable
from dataclasses import asdict, dataclass
from typing import Any

from app.consumers.errors import NeedsHumanReview, PermanentError, RetryableError
from app.llm.providers.fixture_provider import FixtureMissingError

REFUSED_CODE = "LLM_REFUSED"


@dataclass(frozen=True)
class CaseFailure:
    """A case the agent gave no usable answer for. It does not stop the run (AC-9): the report
    counts it, and each evaluation says how its metrics treat it."""

    id: str
    code: str
    refused: bool

    def as_json(self) -> dict[str, Any]:
        return asdict(self)


class Failures:
    def __init__(self) -> None:
        self.items: list[CaseFailure] = []

    async def guard[T](self, case_id: str, call: Awaitable[T]) -> T | None:
        """The result of `call`, or None after noting why the agent gave none."""
        try:
            return await call
        except FixtureMissingError:
            # A replay asking for a reply its recording lacks would report made-up failures.
            raise
        except NeedsHumanReview as error:
            self.items.append(CaseFailure(case_id, error.code, error.code == REFUSED_CODE))
        except PermanentError as error:
            self.items.append(CaseFailure(case_id, error.code, False))
        except RetryableError as error:
            self.items.append(CaseFailure(case_id, f"RETRYABLE: {error}"[:80], False))
        return None

    @property
    def refused(self) -> int:
        return sum(item.refused for item in self.items)

    def as_json(self) -> dict[str, Any]:
        return {
            "failed": len(self.items),
            "refused": self.refused,
            "cases": [item.as_json() for item in self.items],
        }


def normalise(text: str) -> str:
    """NFC, lower case, one space between words: how texts of fields compare."""
    return " ".join(unicodedata.normalize("NFC", text).casefold().split())

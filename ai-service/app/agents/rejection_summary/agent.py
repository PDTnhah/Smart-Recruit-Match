"""Rejection summary: one structured LLM call that writes a paragraph on why HR rejected the
nominations of a closed campaign (US-6.5 AC-8, PRD › Vòng phản hồi, FR-34, CONTEXT D71).

1. Read the rejections through core.v_ai_hr_rejections: the position, the reason code and HR's note.
   The view has already masked the student (BR-03).
2. Group them by position into one <ghi_chu_hr> block. The notes are data, not instructions
   (AGENTS › Invariant 6).
3. Call the LLMClient with effort low and the RejectionSummaryDraft schema. The schema has no count.
   The backend counts the rejections by reason and prints the counts beside the text (Invariant 1).

The result names its model and prompt (Invariant 12).
"""

import logging
from typing import Any, Self

from pydantic import ConfigDict, model_validator

from app.consumers.errors import PermanentError
from app.contracts.rejection_summarize_job import RejectionSummarizeJob
from app.contracts.rejection_summarize_output import RejectionSummarizeOutput
from app.contracts.rejection_summary_draft import RejectionSummaryDraft
from app.llm.client import LLMClient
from app.llm.effort import EFFORT_BY_AGENT
from app.parsing import clean_text
from app.prompts.registry import PromptRegistry

from .source import HrRejection, RejectionSourceRepo

logger = logging.getLogger(__name__)

AGENT = "rejection_summary"
MAX_NOTE_CHARACTERS = 500
"""A note is a sentence or two. A longer one is cut, so pasted text cannot inflate the cost."""
MAX_REJECTIONS = 300
"""How many rejections reach the prompt. A campaign has far fewer; a larger one gives each position
its turn, so every position is in the prompt."""


class CheckedRejectionSummary(RejectionSummaryDraft):
    """The generated contract plus a check that JSON Schema cannot carry: Zod trims the summary
    before it checks the length (`.trim().min(1)`). A blank answer is invalid output, so the
    LLMClient asks again rather than letting the backend refuse the result."""

    # The schema sent to the LLM keeps the contract's description, not this docstring.
    model_config = ConfigDict(
        title="RejectionSummaryDraft",
        json_schema_extra={"description": "Structured output of the rejection summary agent"},
    )

    @model_validator(mode="after")
    def _as_zod_reads_it(self) -> Self:
        if not self.summary.strip():
            raise ValueError("summary must not be blank")
        return self


class RejectionSummarizer:
    """The REJECTION_SUMMARIZE handler: called with the job, returns the result for ai.results."""

    def __init__(
        self, *, sources: RejectionSourceRepo, llm: LLMClient, prompts: PromptRegistry
    ) -> None:
        self._sources = sources
        self._llm = llm
        self._prompts = prompts

    async def __call__(self, job: RejectionSummarizeJob) -> RejectionSummarizeOutput:
        rejections = await self._sources.fetch(job.campaign_id)
        if not rejections:
            # The campaign is not closed, or HR rejected no one: the report says so (AC-9).
            raise PermanentError(
                f"campaign {job.campaign_id} has no rejection to summarise",
                code="NO_REJECTIONS",
            )
        prompt = self._prompts.render(AGENT, {"positions": compose_positions(rejections)})
        result = await self._llm.generate(
            prompt=prompt,
            output_model=CheckedRejectionSummary,
            effort=EFFORT_BY_AGENT[AGENT],
            job_id=job.job_id,
        )
        return RejectionSummarizeOutput(
            prompt_version=result.prompt_version,
            model=result.model,
            campaign_id=job.campaign_id,
            summary=result.data.summary.strip(),
        )


def compose_positions(
    rejections: list[HrRejection], limit: int = MAX_REJECTIONS
) -> list[dict[str, Any]]:
    """Group the rejections by position, in the view's order (JD, then review).

    Past `limit`, rejections are taken in turns, one from each position, so a large campaign keeps
    every position. Each note loses its control and format characters and is cut to
    MAX_NOTE_CHARACTERS. Only the position, the reason and the note reach the prompt, never an id.
    """
    by_jd: dict[int, list[HrRejection]] = {}
    for rejection in rejections:
        by_jd.setdefault(rejection.jd_id, []).append(rejection)
    if len(rejections) > limit:
        logger.warning(
            "rejection summary: %d rejections, %d go to the prompt", len(rejections), limit
        )
        kept: dict[int, int] = dict.fromkeys(by_jd, 0)
        taken = 0
        while taken < limit:
            for jd_id, items in by_jd.items():
                if taken < limit and kept[jd_id] < len(items):
                    kept[jd_id] += 1
                    taken += 1
        by_jd = {jd_id: items[: kept[jd_id]] for jd_id, items in by_jd.items()}
    groups: dict[int, dict[str, Any]] = {}
    for rejection in (item for items in by_jd.values() for item in items):
        note, removed = clean_text(rejection.note.strip(), "note")
        if removed:
            logger.warning("hr review %s: hidden text removed from the note", rejection.review_id)
        group = groups.setdefault(
            rejection.jd_id, {"position": rejection.position, "rejections": []}
        )
        group["rejections"].append(
            {"reason": rejection.reason_code, "note": note[:MAX_NOTE_CHARACTERS] or None}
        )
    return list(groups.values())

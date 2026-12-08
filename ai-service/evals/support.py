"""In-memory parts the agents need besides the LLM, so an evaluation touches no database, queue
or bucket (AD-4, US-6.3 AC-12)."""

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from app.embedding import (
    CatalogSkill,
    EmbeddingRow,
    HashingEmbedder,
    NearestSkill,
    SkillCandidate,
    SkillNormalizer,
    SkillText,
)
from app.parsing import ExtractedText

SYNTHETIC_JOB = UUID(int=0)
"""job_id of evaluation calls: not a job of the system, so ai.llm_calls never matches it."""


class MemoryCatalog:
    def __init__(self, skills: Sequence[CatalogSkill]) -> None:
        self._skills = list(skills)

    async def approved(self) -> list[CatalogSkill]:
        return list(self._skills)

    async def candidates(self, skill_ids: Sequence[int]) -> list[SkillCandidate]:
        return []


class NoEmbeddings:
    """Names are mapped by catalogue name and alias only: nothing is embedded, so no model is
    loaded. The evaluation measures the extraction of the agents, not the embedding model."""

    async def upsert(self, owner_type: str, model: str, rows: Sequence[EmbeddingRow]) -> None:
        return None

    async def skills_without_embedding(self, model: str) -> list[SkillText]:
        return []

    async def prune_skill_embeddings(self, model: str) -> None:
        return None

    async def nearest_skills(
        self, vectors: Sequence[Sequence[float]], model: str
    ) -> list[NearestSkill]:
        return []


class NoProfileEmbeddings:
    async def store_cv(self, cv_id: int, cv_version: int, profile: Any) -> None:
        return None


def catalogue_of(rows: Sequence[dict[str, Any]]) -> list[CatalogSkill]:
    """`[{"name": "React", "aliases": ["ReactJS"], "group": "FRAMEWORK"}]` of the dataset."""
    return [
        CatalogSkill(index, row["name"], list(row.get("aliases", [])), row.get("group", "TOOL"), 0)
        for index, row in enumerate(rows, start=1)
    ]


def skill_normalizer(rows: Sequence[dict[str, Any]]) -> SkillNormalizer:
    return SkillNormalizer(
        catalog=MemoryCatalog(catalogue_of(rows)),
        store=NoEmbeddings(),
        embedder=HashingEmbedder(),
    )


@dataclass
class MemoryFiles:
    """ObjectReader over bytes held in memory."""

    objects: dict[tuple[str, str], bytes]

    async def get_bytes(self, bucket: str, key: str) -> bytes:
        return self.objects[(bucket, key)]


def plain_text(data: bytes) -> ExtractedText:
    """The 'file' of an evaluation CV or JD is its text: nothing to extract, nothing hidden."""
    return ExtractedText(text=data.decode("utf-8"), removed=(), has_text_layer=True)

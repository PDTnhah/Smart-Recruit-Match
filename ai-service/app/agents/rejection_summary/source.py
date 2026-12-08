"""HR's rejections of a closed campaign, read through core.v_ai_hr_rejections (AD-4, US-6.5).

The view has no student id, name or code. It gives the position, the reason code and HR's note. In
the note, the nominated student's full name and student code are already replaced by [SV] (BR-03,
CONTEXT D71). The view lists only campaigns that are CLOSED.
"""

from dataclasses import dataclass
from typing import Protocol

from psycopg.rows import class_row
from psycopg_pool import AsyncConnectionPool

SOURCE_SQL = (
    "SELECT review_id, jd_id, position, reason_code, note FROM core.v_ai_hr_rejections "
    "WHERE campaign_id = %s ORDER BY jd_id, review_id"
)


@dataclass(frozen=True)
class HrRejection:
    review_id: int
    jd_id: int
    position: str
    """Title of the JD."""
    reason_code: str
    note: str
    """HR's note with the student masked; empty when HR wrote none."""


class RejectionSourceRepo(Protocol):
    async def fetch(self, campaign_id: int) -> list[HrRejection]: ...


class PostgresRejectionSourceRepo:
    def __init__(self, pool: AsyncConnectionPool) -> None:
        self._pool = pool

    async def fetch(self, campaign_id: int) -> list[HrRejection]:
        async with (
            self._pool.connection() as conn,
            conn.cursor(row_factory=class_row(HrRejection)) as cursor,
        ):
            await cursor.execute(SOURCE_SQL, (campaign_id,))
            return await cursor.fetchall()

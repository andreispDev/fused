"""Model calls in SQLite, added up per model for the dashboard."""

import sqlalchemy as sa
from sqlalchemy import func
from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import UsageRow
from app.domain.enums import UsageKind
from app.domain.stats import GenerationStats, ModelUsage


class SqlUsageRepository:
    """Implements UsageRecorder and UsageReader."""

    def __init__(self, sessions: SessionFactory) -> None:
        self._sessions = sessions

    def record(self, stats: GenerationStats) -> None:
        """Save one call."""
        row = UsageRow(
            kind=stats.kind.value,
            model=stats.model,
            prompt_tokens=stats.prompt_tokens,
            output_tokens=stats.output_tokens,
            eval_ms=stats.eval_ms,
            total_ms=stats.total_ms,
            created_at=stats.created_at,
        )
        with self._sessions() as session:
            session.add(row)
            session.commit()

    def by_model(self) -> list[ModelUsage]:
        """Totals per model, the most used first."""
        calls = func.count(col(UsageRow.id))
        # sqlalchemy's select: sqlmodel's only types up to four columns.
        statement = (
            sa.select(
                col(UsageRow.model),
                calls,
                func.sum(col(UsageRow.prompt_tokens)),
                func.sum(col(UsageRow.output_tokens)),
                func.sum(col(UsageRow.eval_ms)),
            )
            .group_by(col(UsageRow.model))
            .order_by(calls.desc())
        )
        with self._sessions() as session:
            rows = session.execute(statement).all()
        return [
            ModelUsage(m, int(c), int(p or 0), int(o or 0), int(e or 0)) for m, c, p, o, e in rows
        ]

    def count(self, kind: UsageKind) -> int:
        """How many calls of one kind."""
        statement = select(func.count()).where(UsageRow.kind == kind.value)
        with self._sessions() as session:
            return int(session.exec(statement).one())

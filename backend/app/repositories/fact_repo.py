"""Project memory facts in SQLite. The text goes through the cipher."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import MemoryFactRow
from app.domain.interfaces import Cipher
from app.domain.models import MemoryFact
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlFactRepository(BaseRepository[MemoryFactRow]):
    """Implements FactRepository and Resealable."""

    row_type = MemoryFactRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_for_project(self, project_id: str) -> list[MemoryFact]:
        """A project's facts, oldest first."""
        statement = (
            select(MemoryFactRow)
            .where(MemoryFactRow.project_id == project_id)
            .order_by(col(MemoryFactRow.created_at))
        )
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, fact_id: str) -> MemoryFact | None:
        """One fact, or None."""
        row = self._get_row(fact_id)
        return self._to_domain(row) if row else None

    def save(self, fact: MemoryFact) -> MemoryFact:
        """Insert or update."""
        row = MemoryFactRow(
            id=fact.id,
            project_id=fact.project_id,
            text=self._cipher.seal(fact.text),
            pinned=fact.pinned,
            source_conversation_id=fact.source_conversation_id,
            created_at=fact.created_at,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, fact_id: str) -> bool:
        """Delete a fact. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(MemoryFactRow, fact_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def reseal_all(self) -> int:
        """Rewrite every fact with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(MemoryFactRow)).all()
            for row in rows:
                row.text = self._cipher.seal(self._cipher.open(row.text))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: MemoryFactRow) -> MemoryFact:
        return MemoryFact(
            id=row.id,
            project_id=row.project_id,
            text=self._cipher.open(row.text),
            created_at=as_utc(row.created_at),
            pinned=row.pinned,
            source_conversation_id=row.source_conversation_id,
        )

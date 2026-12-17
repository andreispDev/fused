"""Project notes in SQLite. Title and body go through the cipher."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import NoteRow
from app.domain.interfaces import Cipher
from app.domain.models import Note
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlNoteRepository(BaseRepository[NoteRow]):
    """Implements NoteRepository and Resealable."""

    row_type = NoteRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_for_project(self, project_id: str) -> list[Note]:
        """A project's notes, last changed first."""
        statement = (
            select(NoteRow)
            .where(NoteRow.project_id == project_id)
            .order_by(col(NoteRow.updated_at).desc())
        )
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, note_id: str) -> Note | None:
        """One note, or None."""
        row = self._get_row(note_id)
        return self._to_domain(row) if row else None

    def save(self, note: Note) -> Note:
        """Insert or update."""
        row = NoteRow(
            id=note.id,
            project_id=note.project_id,
            title=self._cipher.seal(note.title),
            body=self._cipher.seal(note.body),
            created_at=note.created_at,
            updated_at=note.updated_at,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, note_id: str) -> bool:
        """Delete a note. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(NoteRow, note_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def reseal_all(self) -> int:
        """Rewrite every note with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(NoteRow)).all()
            for row in rows:
                row.title = self._cipher.seal(self._cipher.open(row.title))
                row.body = self._cipher.seal(self._cipher.open(row.body))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: NoteRow) -> Note:
        return Note(
            id=row.id,
            project_id=row.project_id,
            title=self._cipher.open(row.title),
            body=self._cipher.open(row.body),
            created_at=as_utc(row.created_at),
            updated_at=as_utc(row.updated_at),
        )

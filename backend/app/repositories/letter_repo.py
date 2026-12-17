"""Letters in SQLite. Title and HTML go through the cipher."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import LetterRow
from app.domain.documents import Letter
from app.domain.interfaces import Cipher
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlLetterRepository(BaseRepository[LetterRow]):
    """Implements LetterRepository and Resealable."""

    row_type = LetterRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_all(self) -> list[Letter]:
        """Every letter, last changed first."""
        statement = select(LetterRow).order_by(col(LetterRow.updated_at).desc())
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, letter_id: str) -> Letter | None:
        """One letter, or None."""
        row = self._get_row(letter_id)
        return self._to_domain(row) if row else None

    def save(self, letter: Letter) -> Letter:
        """Insert or update."""
        row = LetterRow(
            id=letter.id,
            title=self._cipher.seal(letter.title),
            html=self._cipher.seal(letter.html),
            created_at=letter.created_at,
            updated_at=letter.updated_at,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, letter_id: str) -> bool:
        """Delete a letter. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(LetterRow, letter_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def delete_all(self) -> int:
        """Delete every row without reading it (after a PIN reset it can't be opened)."""
        with self._sessions() as session:
            rows = session.exec(select(LetterRow)).all()
            for row in rows:
                session.delete(row)
            session.commit()
            return len(rows)

    def reseal_all(self) -> int:
        """Rewrite every letter with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(LetterRow)).all()
            for row in rows:
                row.title = self._cipher.seal(self._cipher.open(row.title))
                row.html = self._cipher.seal(self._cipher.open(row.html))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: LetterRow) -> Letter:
        return Letter(
            id=row.id,
            title=self._cipher.open(row.title),
            html=self._cipher.open(row.html),
            created_at=as_utc(row.created_at),
            updated_at=as_utc(row.updated_at),
        )

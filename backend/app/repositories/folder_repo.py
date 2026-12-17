"""Sidebar folders (projects) in SQLite. Project instructions go through the cipher."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import FolderRow
from app.domain.interfaces import Cipher
from app.domain.models import Folder
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlFolderRepository(BaseRepository[FolderRow]):
    """Implements FolderRepository and Resealable."""

    row_type = FolderRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_all(self) -> list[Folder]:
        """All folders, oldest first (the order they were made)."""
        statement = select(FolderRow).order_by(col(FolderRow.created_at))
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, folder_id: str) -> Folder | None:
        """One folder, or None."""
        row = self._get_row(folder_id)
        return self._to_domain(row) if row else None

    def save(self, folder: Folder) -> Folder:
        """Insert or update."""
        row = FolderRow(
            id=folder.id,
            name=folder.name,
            created_at=folder.created_at,
            instructions=self._cipher.seal(folder.instructions),
            default_role_id=folder.default_role_id,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, folder_id: str) -> bool:
        """Delete a folder. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(FolderRow, folder_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def reseal_all(self) -> int:
        """Rewrite every project's instructions with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(FolderRow)).all()
            for row in rows:
                row.instructions = self._cipher.seal(self._cipher.open(row.instructions))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: FolderRow) -> Folder:
        return Folder(
            id=row.id,
            name=row.name,
            created_at=as_utc(row.created_at),
            instructions=self._cipher.open(row.instructions),
            default_role_id=row.default_role_id,
        )

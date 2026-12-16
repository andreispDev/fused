"""Sidebar folders in SQLite."""

from sqlmodel import col, select

from app.db.tables import FolderRow
from app.domain.models import Folder
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


def _to_domain(row: FolderRow) -> Folder:
    return Folder(id=row.id, name=row.name, created_at=as_utc(row.created_at))


class SqlFolderRepository(BaseRepository[FolderRow]):
    """Implements FolderRepository."""

    row_type = FolderRow

    def list_all(self) -> list[Folder]:
        """All folders, oldest first (the order they were made)."""
        statement = select(FolderRow).order_by(col(FolderRow.created_at))
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

    def get(self, folder_id: str) -> Folder | None:
        """One folder, or None."""
        row = self._get_row(folder_id)
        return _to_domain(row) if row else None

    def save(self, folder: Folder) -> Folder:
        """Insert or update."""
        row = FolderRow(id=folder.id, name=folder.name, created_at=folder.created_at)
        return _to_domain(self._save_row(row))

    def delete(self, folder_id: str) -> bool:
        """Delete a folder. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(FolderRow, folder_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

"""Which folder on this computer each project reads from."""

from app.db.tables import LinkedFolderRow
from app.domain.workspace import LinkedFolder
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


def _to_domain(row: LinkedFolderRow) -> LinkedFolder:
    return LinkedFolder(
        project_id=row.project_id,
        path=row.path,
        linked_at=as_utc(row.linked_at),
        indexed_at=as_utc(row.indexed_at) if row.indexed_at else None,
        skipped=row.skipped,
    )


class SqlLinkedFolderRepository(BaseRepository[LinkedFolderRow]):
    """Implements LinkedFolderRepository."""

    row_type = LinkedFolderRow

    def get(self, project_id: str) -> LinkedFolder | None:
        """The project's folder, or None."""
        row = self._get_row(project_id)
        return _to_domain(row) if row else None

    def save(self, folder: LinkedFolder) -> LinkedFolder:
        """Insert or update."""
        row = LinkedFolderRow(
            project_id=folder.project_id,
            path=folder.path,
            linked_at=folder.linked_at,
            indexed_at=folder.indexed_at,
            skipped=folder.skipped,
        )
        return _to_domain(self._save_row(row))

    def delete(self, project_id: str) -> bool:
        """Unlink. False if the project had no folder."""
        with self._sessions() as session:
            row = session.get(LinkedFolderRow, project_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

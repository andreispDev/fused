"""Uploaded-file records in SQLite."""

from sqlmodel import col, select

from app.db.tables import FileRow
from app.domain.enums import FileStatus
from app.domain.models import FileRecord
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc

_UNFINISHED = [FileStatus.UPLOADED, FileStatus.PARSING, FileStatus.INDEXING]


def _to_domain(row: FileRow) -> FileRecord:
    return FileRecord(
        id=row.id,
        conversation_id=row.conversation_id,
        project_id=row.project_id,
        content_hash=row.content_hash,
        original_name=row.original_name,
        extension=row.extension,
        mime=row.mime,
        size_bytes=row.size_bytes,
        status=FileStatus(row.status),
        created_at=as_utc(row.created_at),
        page_count=row.page_count,
        chunk_count=row.chunk_count,
        error_msg=row.error_msg,
        folder_path=row.folder_path,
        folder_stamp=row.folder_stamp,
    )


def _to_row(record: FileRecord) -> FileRow:
    return FileRow(
        id=record.id,
        conversation_id=record.conversation_id,
        project_id=record.project_id,
        content_hash=record.content_hash,
        original_name=record.original_name,
        extension=record.extension,
        mime=record.mime,
        size_bytes=record.size_bytes,
        status=record.status.value,
        created_at=record.created_at,
        page_count=record.page_count,
        chunk_count=record.chunk_count,
        error_msg=record.error_msg,
        folder_path=record.folder_path,
        folder_stamp=record.folder_stamp,
    )


class SqlFileRepository(BaseRepository[FileRow]):
    """Implements FileRepository."""

    row_type = FileRow

    def get(self, file_id: str) -> FileRecord | None:
        """One file record, or None."""
        row = self._get_row(file_id)
        return _to_domain(row) if row else None

    def save(self, record: FileRecord) -> FileRecord:
        """Insert or update."""
        return _to_domain(self._save_row(_to_row(record)))

    def delete(self, file_id: str) -> None:
        """Remove the record (no error if it is already gone)."""
        with self._sessions() as session:
            row = session.get(FileRow, file_id)
            if row is not None:
                session.delete(row)
                session.commit()

    def list_all(self) -> list[FileRecord]:
        """Every uploaded file."""
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(select(FileRow)).all()]

    def list_unfinished(self) -> list[FileRecord]:
        """Files whose indexing never finished (e.g. the app was closed mid-way)."""
        statement = select(FileRow).where(col(FileRow.status).in_(_UNFINISHED))
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

    def list_for_conversation(self, conversation_id: str) -> list[FileRecord]:
        """A chat's files, oldest first (the order they were added)."""
        statement = (
            select(FileRow)
            .where(FileRow.conversation_id == conversation_id)
            .order_by(col(FileRow.created_at))
        )
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

    def list_for_project(self, project_id: str) -> list[FileRecord]:
        """A project's shared files, oldest first."""
        statement = (
            select(FileRow)
            .where(FileRow.project_id == project_id)
            .order_by(col(FileRow.created_at))
        )
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

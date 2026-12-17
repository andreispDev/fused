"""Proposed file changes in SQLite. The request, summary and file texts go through the cipher."""

from sqlmodel import Session, col, select

from app.db.engine import SessionFactory
from app.db.tables import ChangeSetRow, FileChangeRow
from app.domain.interfaces import Cipher
from app.domain.workspace import ChangeSet, ChangeStatus, FileChange
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlChangeSetRepository(BaseRepository[ChangeSetRow]):
    """Implements ChangeSetRepository and Resealable."""

    row_type = ChangeSetRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_for_project(self, project_id: str) -> list[ChangeSet]:
        """The project's change sets, newest first."""
        statement = (
            select(ChangeSetRow)
            .where(ChangeSetRow.project_id == project_id)
            .order_by(col(ChangeSetRow.created_at).desc())
        )
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, change_set_id: str) -> ChangeSet | None:
        """One change set with its file changes, or None."""
        row = self._get_row(change_set_id)
        return self._to_domain(row) if row else None

    def get_change(self, change_id: str) -> FileChange | None:
        """One file change, or None."""
        with self._sessions() as session:
            row = session.get(FileChangeRow, change_id)
        return self._change(row) if row else None

    def save(self, change_set: ChangeSet) -> ChangeSet:
        """Insert or update the set and every file change in it."""
        row = ChangeSetRow(
            id=change_set.id,
            project_id=change_set.project_id,
            request=self._cipher.seal(change_set.request),
            summary=self._cipher.seal(change_set.summary),
            created_at=change_set.created_at,
        )
        self._save_row(row)
        for change in change_set.changes:
            self.save_change(change)
        saved = self.get(change_set.id)
        assert saved is not None  # just written
        return saved

    def save_change(self, change: FileChange) -> FileChange:
        """Insert or update one file change."""
        row = FileChangeRow(
            id=change.id,
            change_set_id=change.change_set_id,
            relative=change.relative,
            before_sha256=change.before_sha256,
            before_text=self._cipher.seal(change.before_text),
            after_text=self._cipher.seal(change.after_text),
            status=change.status.value,
            after_sha256=change.after_sha256,
        )
        with self._sessions() as session:
            session.merge(row)
            session.commit()
        return change

    def delete_for_project(self, project_id: str) -> list[str]:
        """Delete a project's change sets without reading them; the ids of their file changes."""
        with self._sessions() as session:
            sets = session.exec(select(ChangeSetRow).where(ChangeSetRow.project_id == project_id))
            ids = [row.id for row in sets.all()]
            return self._delete(session, ids)

    def delete_all(self) -> list[str]:
        """Delete every change set without reading it; the ids of their file changes."""
        with self._sessions() as session:
            return self._delete(session, [row.id for row in session.exec(select(ChangeSetRow))])

    def reseal_all(self) -> int:
        """Rewrite every sealed text with the cipher's current state."""
        with self._sessions() as session:
            sets = session.exec(select(ChangeSetRow)).all()
            for row in sets:
                row.request = self._reseal(row.request)
                row.summary = self._reseal(row.summary)
                session.add(row)
            for change in session.exec(select(FileChangeRow)).all():
                change.before_text = self._reseal(change.before_text)
                change.after_text = self._reseal(change.after_text)
                session.add(change)
            session.commit()
            return len(sets)

    def _reseal(self, text: str) -> str:
        return self._cipher.seal(self._cipher.open(text))

    @staticmethod
    def _delete(session: Session, set_ids: list[str]) -> list[str]:
        statement = select(FileChangeRow).where(col(FileChangeRow.change_set_id).in_(set_ids))
        changes = session.exec(statement).all()
        change_ids = [change.id for change in changes]
        for row in [*changes, *[session.get(ChangeSetRow, i) for i in set_ids]]:
            if row is not None:
                session.delete(row)
        session.commit()
        return change_ids

    def _to_domain(self, row: ChangeSetRow) -> ChangeSet:
        statement = select(FileChangeRow).where(FileChangeRow.change_set_id == row.id)
        with self._sessions() as session:
            changes = sorted(session.exec(statement).all(), key=lambda change: change.relative)
        return ChangeSet(
            id=row.id,
            project_id=row.project_id,
            request=self._cipher.open(row.request),
            summary=self._cipher.open(row.summary),
            created_at=as_utc(row.created_at),
            changes=tuple(self._change(change) for change in changes),
        )

    def _change(self, row: FileChangeRow) -> FileChange:
        return FileChange(
            id=row.id,
            change_set_id=row.change_set_id,
            relative=row.relative,
            before_sha256=row.before_sha256,
            before_text=self._cipher.open(row.before_text),
            after_text=self._cipher.open(row.after_text),
            status=ChangeStatus(row.status),
            after_sha256=row.after_sha256,
        )

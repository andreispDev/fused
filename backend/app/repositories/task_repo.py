"""Project tasks in SQLite. The title goes through the cipher."""

from datetime import datetime

from sqlmodel import col, select
from sqlmodel.sql.expression import SelectOfScalar

from app.core.constants import LOCKED_REMINDER_TITLE
from app.core.errors import AppLocked
from app.db.engine import SessionFactory
from app.db.tables import TaskRow
from app.domain.enums import Repeat
from app.domain.interfaces import Cipher
from app.domain.models import Task
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlTaskRepository(BaseRepository[TaskRow]):
    """Implements TaskRepository and Resealable."""

    row_type = TaskRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_for_project(self, project_id: str) -> list[Task]:
        """A project's tasks, oldest first."""
        statement = (
            select(TaskRow)
            .where(TaskRow.project_id == project_id)
            .order_by(col(TaskRow.created_at))
        )
        return self._list(statement)

    def list_open(self) -> list[Task]:
        """Every task not done yet, in any project."""
        return self._list(select(TaskRow).where(col(TaskRow.done).is_(False)))

    def list_reminders_due(self, until: datetime) -> list[Task]:
        """Open tasks whose reminder time has come and that were not shown yet.

        Readable while the app is locked (the title then says so), so no reminder is lost.
        """
        statement = (
            select(TaskRow)
            .where(col(TaskRow.done).is_(False), col(TaskRow.reminded).is_(False))
            .where(col(TaskRow.remind_at).is_not(None), col(TaskRow.remind_at) <= until)
            .order_by(col(TaskRow.remind_at))
        )
        return self._list(statement, locked_title=LOCKED_REMINDER_TITLE)

    def get(self, task_id: str) -> Task | None:
        """One task, or None."""
        row = self._get_row(task_id)
        return self._to_domain(row) if row else None

    def save(self, task: Task) -> Task:
        """Insert or update."""
        row = TaskRow(
            id=task.id,
            project_id=task.project_id,
            title=self._cipher.seal(task.title),
            done=task.done,
            due_date=task.due_date,
            remind_at=task.remind_at,
            repeat=task.repeat.value,
            reminded=task.reminded,
            reminder_missed=task.reminder_missed,
            created_at=task.created_at,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, task_id: str) -> bool:
        """Delete a task. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(TaskRow, task_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def reseal_all(self) -> int:
        """Rewrite every task title with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(TaskRow)).all()
            for row in rows:
                row.title = self._cipher.seal(self._cipher.open(row.title))
                session.add(row)
            session.commit()
            return len(rows)

    def _list(
        self, statement: SelectOfScalar[TaskRow], locked_title: str | None = None
    ) -> list[Task]:
        with self._sessions() as session:
            return [self._to_domain(row, locked_title) for row in session.exec(statement).all()]

    def _to_domain(self, row: TaskRow, locked_title: str | None = None) -> Task:
        return Task(
            id=row.id,
            project_id=row.project_id,
            title=self._title(row.title, locked_title),
            created_at=as_utc(row.created_at),
            done=row.done,
            due_date=row.due_date,
            remind_at=as_utc(row.remind_at) if row.remind_at else None,
            repeat=Repeat(row.repeat),
            reminded=row.reminded,
            reminder_missed=row.reminder_missed,
        )

    def _title(self, sealed: str, locked_title: str | None) -> str:
        """The title; while locked, `locked_title` instead (only where the caller allows it)."""
        if locked_title is None:
            return self._cipher.open(sealed)
        try:
            return self._cipher.open(sealed)
        except AppLocked:
            return locked_title

"""Shared get/save for repositories keyed by a string id."""

from typing import Generic, TypeVar

from sqlmodel import SQLModel

from app.db.engine import SessionFactory

RowT = TypeVar("RowT", bound=SQLModel)


class BaseRepository(Generic[RowT]):
    """Generic CRUD helpers; subclasses map rows to domain objects."""

    row_type: type[RowT]

    def __init__(self, sessions: SessionFactory) -> None:
        self._sessions = sessions

    def _get_row(self, row_id: str) -> RowT | None:
        with self._sessions() as session:
            return session.get(self.row_type, row_id)

    def _save_row(self, row: RowT) -> RowT:
        """Insert or update (by primary key)."""
        with self._sessions() as session:
            merged = session.merge(row)
            session.commit()
            session.refresh(merged)
            return merged

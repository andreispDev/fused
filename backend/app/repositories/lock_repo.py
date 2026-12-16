"""The wrapped data key in SQLite (a single row)."""

from app.db.engine import SessionFactory
from app.db.tables import LockRow
from app.domain.security import WrappedKey

_ROW_ID = "lock"


class SqlLockStore:
    """Implements LockStore."""

    def __init__(self, sessions: SessionFactory) -> None:
        self._sessions = sessions

    def get(self) -> WrappedKey | None:
        """The wrapped key, or None when the lock is off."""
        with self._sessions() as session:
            row = session.get(LockRow, _ROW_ID)
            return WrappedKey(salt=row.salt, blob=row.blob) if row else None

    def save(self, wrapped: WrappedKey) -> None:
        """Insert or replace the wrapped key."""
        with self._sessions() as session:
            session.merge(LockRow(id=_ROW_ID, salt=wrapped.salt, blob=wrapped.blob))
            session.commit()

    def clear(self) -> None:
        """Remove the wrapped key (the lock is off)."""
        with self._sessions() as session:
            row = session.get(LockRow, _ROW_ID)
            if row is not None:
                session.delete(row)
                session.commit()

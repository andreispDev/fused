"""Secrets in SQLite, in the settings table under a "secret." key, sealed by the cipher."""

from sqlmodel import col, select

from app.core.constants import SECRET_KEY_PREFIX, UNREADABLE_PLACEHOLDER
from app.db.engine import SessionFactory
from app.db.tables import SettingRow
from app.domain.interfaces import Cipher


class SqlSecretRepository:
    """Implements SecretStore and Resealable."""

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        self._sessions = sessions
        self._cipher = cipher

    def get(self, name: str) -> str | None:
        """The secret, or None if there is none (or it can no longer be decrypted)."""
        with self._sessions() as session:
            row = session.get(SettingRow, SECRET_KEY_PREFIX + name)
        if row is None:
            return None
        value = self._cipher.open(row.value)
        return None if value == UNREADABLE_PLACEHOLDER else value

    def put(self, name: str, value: str) -> None:
        """Save or replace the secret."""
        with self._sessions() as session:
            session.merge(SettingRow(key=SECRET_KEY_PREFIX + name, value=self._cipher.seal(value)))
            session.commit()

    def delete(self, name: str) -> None:
        """Remove the secret, if it exists."""
        with self._sessions() as session:
            row = session.get(SettingRow, SECRET_KEY_PREFIX + name)
            if row is not None:
                session.delete(row)
                session.commit()

    def reseal_all(self) -> int:
        """Rewrite every secret with the cipher's current state (lock on/off)."""
        with self._sessions() as session:
            statement = select(SettingRow).where(col(SettingRow.key).startswith(SECRET_KEY_PREFIX))
            rows = session.exec(statement).all()
            for row in rows:
                row.value = self._cipher.seal(self._cipher.open(row.value))
                session.add(row)
            session.commit()
            return len(rows)

"""User settings in SQLite (one row per settings group)."""

from sqlmodel import select

from app.db.engine import SessionFactory
from app.db.tables import SettingRow


class SqlSettingsRepository:
    """Implements SettingsRepository."""

    def __init__(self, sessions: SessionFactory) -> None:
        self._sessions = sessions

    def get_all(self) -> dict[str, str]:
        """Every stored key and its JSON text."""
        with self._sessions() as session:
            return {row.key: row.value for row in session.exec(select(SettingRow)).all()}

    def set_many(self, values: dict[str, str]) -> None:
        """Insert or replace several keys at once."""
        with self._sessions() as session:
            for key, value in values.items():
                session.merge(SettingRow(key=key, value=value))
            session.commit()

"""Templates in SQLite (the Word files themselves are on disk). Name and fields are sealed."""

import json

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import TemplateRow
from app.domain.documents import Template
from app.domain.interfaces import Cipher
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlTemplateRepository(BaseRepository[TemplateRow]):
    """Implements TemplateRepository and Resealable."""

    row_type = TemplateRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_all(self) -> list[Template]:
        """Every template, newest first."""
        statement = select(TemplateRow).order_by(col(TemplateRow.created_at).desc())
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, template_id: str) -> Template | None:
        """One template, or None."""
        row = self._get_row(template_id)
        return self._to_domain(row) if row else None

    def save(self, template: Template) -> Template:
        """Insert or update."""
        row = TemplateRow(
            id=template.id,
            name=self._cipher.seal(template.name),
            fields=self._cipher.seal(json.dumps(list(template.fields))),
            created_at=template.created_at,
        )
        return self._to_domain(self._save_row(row))

    def delete(self, template_id: str) -> bool:
        """Delete a template's record. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(TemplateRow, template_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def delete_all(self) -> int:
        """Delete every row without reading it (after a PIN reset it can't be opened)."""
        with self._sessions() as session:
            rows = session.exec(select(TemplateRow)).all()
            for row in rows:
                session.delete(row)
            session.commit()
            return len(rows)

    def reseal_all(self) -> int:
        """Rewrite every template record with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(TemplateRow)).all()
            for row in rows:
                row.name = self._cipher.seal(self._cipher.open(row.name))
                row.fields = self._cipher.seal(self._cipher.open(row.fields))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: TemplateRow) -> Template:
        fields = json.loads(self._cipher.open(row.fields))
        return Template(
            id=row.id,
            name=self._cipher.open(row.name),
            fields=tuple(str(field) for field in fields),
            created_at=as_utc(row.created_at),
        )

"""The user's own roles in SQLite. Instructions go through the cipher."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import RoleRow
from app.domain.enums import AnswerFormat, RoleBase
from app.domain.interfaces import Cipher
from app.domain.models import Role, utc_now
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlRoleRepository(BaseRepository[RoleRow]):
    """Implements RoleRepository and Resealable."""

    row_type = RoleRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_all(self) -> list[Role]:
        """The user's roles, oldest first."""
        statement = select(RoleRow).order_by(col(RoleRow.created_at))
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, role_id: str) -> Role | None:
        """One role, or None."""
        row = self._get_row(role_id)
        return self._to_domain(row) if row else None

    def save(self, role: Role) -> Role:
        """Insert or update."""
        row = RoleRow(
            id=role.id,
            name=role.name,
            base=role.base.value,
            instructions=self._cipher.seal(role.instructions),
            answer_format=role.answer_format.value if role.answer_format else None,
            created_at=role.created_at or utc_now(),
        )
        return self._to_domain(self._save_row(row))

    def delete(self, role_id: str) -> bool:
        """Delete a role. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(RoleRow, role_id)
            if row is None:
                return False
            session.delete(row)
            session.commit()
            return True

    def reseal_all(self) -> int:
        """Rewrite every role's instructions with the cipher's current state."""
        with self._sessions() as session:
            rows = session.exec(select(RoleRow)).all()
            for row in rows:
                row.instructions = self._cipher.seal(self._cipher.open(row.instructions))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: RoleRow) -> Role:
        return Role(
            id=row.id,
            name=row.name,
            base=RoleBase(row.base),
            instructions=self._cipher.open(row.instructions),
            answer_format=AnswerFormat(row.answer_format) if row.answer_format else None,
            created_at=as_utc(row.created_at),
        )

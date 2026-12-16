"""Messages in SQLite. Content and sources go through the cipher (encrypted when locked)."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import MessageRow
from app.domain.enums import ChatMode, MessageRole
from app.domain.interfaces import Cipher
from app.domain.models import Message
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlMessageRepository(BaseRepository[MessageRow]):
    """Implements MessageRepository and Resealable."""

    row_type = MessageRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def save(self, message: Message) -> Message:
        """Insert or update."""
        return self._to_domain(self._save_row(self._to_row(message)))

    def list_for_conversation(self, conversation_id: str) -> list[Message]:
        """All messages of a conversation, oldest first."""
        statement = (
            select(MessageRow)
            .where(MessageRow.conversation_id == conversation_id)
            .order_by(col(MessageRow.created_at))
        )
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def recent(self, conversation_id: str, limit: int) -> list[Message]:
        """The last `limit` messages, oldest first."""
        statement = (
            select(MessageRow)
            .where(MessageRow.conversation_id == conversation_id)
            .order_by(col(MessageRow.created_at).desc())
            .limit(limit)
        )
        with self._sessions() as session:
            rows = session.exec(statement).all()
        return [self._to_domain(row) for row in reversed(rows)]

    def list_newest_first(self, conversation_id: str | None) -> list[Message]:
        """Every message (of one conversation, or of all), newest first, as readable text."""
        statement = select(MessageRow).order_by(col(MessageRow.created_at).desc())
        if conversation_id is not None:
            statement = statement.where(MessageRow.conversation_id == conversation_id)
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def reseal_all(self) -> int:
        """Rewrite every message with the cipher's current state; returns how many."""
        with self._sessions() as session:
            rows = session.exec(select(MessageRow)).all()
            for row in rows:
                row.content = self._cipher.seal(self._cipher.open(row.content))
                row.sources_json = self._reseal_optional(row.sources_json)
                session.add(row)
            session.commit()
            return len(rows)

    def _reseal_optional(self, text: str | None) -> str | None:
        return None if text is None else self._cipher.seal(self._cipher.open(text))

    def _to_domain(self, row: MessageRow) -> Message:
        sources = row.sources_json
        return Message(
            id=row.id,
            conversation_id=row.conversation_id,
            role=MessageRole(row.role),
            content=self._cipher.open(row.content),
            mode=ChatMode(row.mode),
            created_at=as_utc(row.created_at),
            sources_json=None if sources is None else self._cipher.open(sources),
        )

    def _to_row(self, message: Message) -> MessageRow:
        sources = message.sources_json
        return MessageRow(
            id=message.id,
            conversation_id=message.conversation_id,
            role=message.role.value,
            content=self._cipher.seal(message.content),
            mode=message.mode.value,
            created_at=message.created_at,
            sources_json=None if sources is None else self._cipher.seal(sources),
        )

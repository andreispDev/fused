"""Messages in SQLite."""

from sqlmodel import col, select

from app.db.tables import MessageRow
from app.domain.enums import ChatMode, MessageRole
from app.domain.models import Message
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


def _to_domain(row: MessageRow) -> Message:
    return Message(
        id=row.id,
        conversation_id=row.conversation_id,
        role=MessageRole(row.role),
        content=row.content,
        mode=ChatMode(row.mode),
        created_at=as_utc(row.created_at),
        sources_json=row.sources_json,
    )


def _to_row(message: Message) -> MessageRow:
    return MessageRow(
        id=message.id,
        conversation_id=message.conversation_id,
        role=message.role.value,
        content=message.content,
        mode=message.mode.value,
        created_at=message.created_at,
        sources_json=message.sources_json,
    )


class SqlMessageRepository(BaseRepository[MessageRow]):
    """Implements MessageRepository."""

    row_type = MessageRow

    def save(self, message: Message) -> Message:
        """Insert or update."""
        return _to_domain(self._save_row(_to_row(message)))

    def list_for_conversation(self, conversation_id: str) -> list[Message]:
        """All messages of a conversation, oldest first."""
        statement = (
            select(MessageRow)
            .where(MessageRow.conversation_id == conversation_id)
            .order_by(col(MessageRow.created_at))
        )
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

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
        return [_to_domain(row) for row in reversed(rows)]

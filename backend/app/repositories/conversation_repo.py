"""Conversations in SQLite."""

from sqlmodel import col, select

from app.db.tables import ConversationRow, MessageRow
from app.domain.models import Conversation
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


def _to_domain(row: ConversationRow) -> Conversation:
    return Conversation(
        id=row.id,
        title=row.title,
        created_at=as_utc(row.created_at),
        updated_at=as_utc(row.updated_at),
        active_file_id=row.active_file_id,
        pinned=row.pinned,
        folder_id=row.folder_id,
    )


def _to_row(conversation: Conversation) -> ConversationRow:
    return ConversationRow(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        active_file_id=conversation.active_file_id,
        pinned=conversation.pinned,
        folder_id=conversation.folder_id,
    )


class SqlConversationRepository(BaseRepository[ConversationRow]):
    """Implements ConversationRepository."""

    row_type = ConversationRow

    def list_recent(self) -> list[Conversation]:
        """All conversations, most recently used first."""
        statement = select(ConversationRow).order_by(col(ConversationRow.updated_at).desc())
        with self._sessions() as session:
            return [_to_domain(row) for row in session.exec(statement).all()]

    def get(self, conversation_id: str) -> Conversation | None:
        """One conversation, or None."""
        row = self._get_row(conversation_id)
        return _to_domain(row) if row else None

    def save(self, conversation: Conversation) -> Conversation:
        """Insert or update."""
        return _to_domain(self._save_row(_to_row(conversation)))

    def delete(self, conversation_id: str) -> bool:
        """Delete a conversation and its messages. False if it did not exist."""
        with self._sessions() as session:
            row = session.get(ConversationRow, conversation_id)
            if row is None:
                return False
            messages = select(MessageRow).where(MessageRow.conversation_id == conversation_id)
            for message in session.exec(messages).all():
                session.delete(message)
            session.delete(row)
            session.commit()
            return True

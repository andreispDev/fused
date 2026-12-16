"""Conversations in SQLite. Titles go through the cipher (encrypted when locked)."""

from sqlmodel import col, select

from app.db.engine import SessionFactory
from app.db.tables import ConversationRow, MessageRow
from app.domain.interfaces import Cipher
from app.domain.models import Conversation
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc


class SqlConversationRepository(BaseRepository[ConversationRow]):
    """Implements ConversationRepository and Resealable."""

    row_type = ConversationRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def list_recent(self) -> list[Conversation]:
        """All conversations, most recently used first."""
        statement = select(ConversationRow).order_by(col(ConversationRow.updated_at).desc())
        with self._sessions() as session:
            return [self._to_domain(row) for row in session.exec(statement).all()]

    def get(self, conversation_id: str) -> Conversation | None:
        """One conversation, or None."""
        row = self._get_row(conversation_id)
        return self._to_domain(row) if row else None

    def save(self, conversation: Conversation) -> Conversation:
        """Insert or update."""
        return self._to_domain(self._save_row(self._to_row(conversation)))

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

    def reseal_all(self) -> int:
        """Rewrite every title with the cipher's current state; returns how many."""
        with self._sessions() as session:
            rows = session.exec(select(ConversationRow)).all()
            for row in rows:
                row.title = self._cipher.seal(self._cipher.open(row.title))
                session.add(row)
            session.commit()
            return len(rows)

    def _to_domain(self, row: ConversationRow) -> Conversation:
        return Conversation(
            id=row.id,
            title=self._cipher.open(row.title),
            created_at=as_utc(row.created_at),
            updated_at=as_utc(row.updated_at),
            active_file_id=row.active_file_id,
            pinned=row.pinned,
            folder_id=row.folder_id,
        )

    def _to_row(self, conversation: Conversation) -> ConversationRow:
        return ConversationRow(
            id=conversation.id,
            title=self._cipher.seal(conversation.title),
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
            active_file_id=conversation.active_file_id,
            pinned=conversation.pinned,
            folder_id=conversation.folder_id,
        )

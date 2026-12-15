"""Create, list, open and delete conversations."""

from app.core.constants import DEFAULT_CONVERSATION_TITLE
from app.core.errors import ConversationNotFound
from app.domain.interfaces import ConversationRepository, MessageRepository
from app.domain.models import Conversation, new_id, utc_now
from app.schemas.conversations import ConversationDetail, ConversationOut, MessageOut


class ConversationService:
    """Conversation CRUD for the sidebar and chat window."""

    def __init__(self, conversations: ConversationRepository, messages: MessageRepository) -> None:
        self._conversations = conversations
        self._messages = messages

    def list(self) -> list[ConversationOut]:
        """All conversations, most recent first."""
        return [ConversationOut.model_validate(c) for c in self._conversations.list_recent()]

    def create(self, title: str | None = None) -> ConversationOut:
        """Start a new, empty conversation."""
        now = utc_now()
        conversation = Conversation(
            id=new_id(),
            title=(title or "").strip() or DEFAULT_CONVERSATION_TITLE,
            created_at=now,
            updated_at=now,
        )
        return ConversationOut.model_validate(self._conversations.save(conversation))

    def detail(self, conversation_id: str) -> ConversationDetail:
        """A conversation with all its messages."""
        conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFound(conversation_id)
        messages = self._messages.list_for_conversation(conversation_id)
        return ConversationDetail(
            **ConversationOut.model_validate(conversation).model_dump(),
            messages=[MessageOut.model_validate(m) for m in messages],
        )

    def delete(self, conversation_id: str) -> None:
        """Delete a conversation and its messages."""
        if not self._conversations.delete(conversation_id):
            raise ConversationNotFound(conversation_id)

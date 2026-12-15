"""Reads and writes the messages of a chat, for ChatService."""

from dataclasses import replace

from app.core.errors import ConversationNotFound
from app.domain.enums import ChatMode, MessageRole
from app.domain.interfaces import ConversationRepository, MessageRepository
from app.domain.models import ChatTurn, Conversation, Message, new_id, utc_now


class ChatHistory:
    """Persistence steps of a chat turn: find the chat, save messages, read memory."""

    def __init__(self, conversations: ConversationRepository, messages: MessageRepository) -> None:
        self._conversations = conversations
        self._messages = messages

    def require(self, conversation_id: str) -> Conversation:
        """The conversation, or ConversationNotFound."""
        conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFound(conversation_id)
        return conversation

    def save_message(
        self,
        conversation_id: str,
        role: MessageRole,
        content: str,
        mode: ChatMode,
        sources_json: str | None = None,
    ) -> Message:
        """Save a message and mark the conversation as just used."""
        conversation = self.require(conversation_id)  # never save into a deleted chat
        message = Message(
            id=new_id(),
            conversation_id=conversation_id,
            role=role,
            content=content,
            mode=mode,
            created_at=utc_now(),
            sources_json=sources_json,
        )
        saved = self._messages.save(message)
        self._conversations.save(replace(conversation, updated_at=utc_now()))
        return saved

    def recent_turns(self, conversation_id: str, limit: int) -> list[ChatTurn]:
        """The last `limit` messages as LLM turns (the conversation memory)."""
        messages = self._messages.recent(conversation_id, limit)
        return [ChatTurn(message.role, message.content) for message in messages]

    def set_title(self, conversation_id: str, title: str) -> None:
        """Rename the conversation."""
        self._conversations.save(replace(self.require(conversation_id), title=title))

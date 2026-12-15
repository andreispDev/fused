"""Request shape for POST /api/chat (the response is a server-sent event stream)."""

from pydantic import BaseModel, Field

from app.core.constants import MAX_CHAT_MESSAGE_CHARS


class ChatRequest(BaseModel):
    """One user message for a conversation."""

    conversation_id: str = Field(min_length=1)
    message: str = Field(min_length=1, max_length=MAX_CHAT_MESSAGE_CHARS)

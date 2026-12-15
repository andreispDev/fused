"""Request/response shapes for /api/conversations."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

from app.core.constants import MAX_TITLE_LENGTH
from app.domain.enums import ChatMode, MessageRole
from app.domain.models import Message
from app.schemas.chat import SourceOut
from app.schemas.files import FileInfo


class ConversationCreate(BaseModel):
    """POST /api/conversations body."""

    title: str | None = Field(default=None, max_length=MAX_TITLE_LENGTH)


class ConversationOut(BaseModel):
    """A conversation without its messages."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    active_file_id: str | None
    created_at: datetime
    updated_at: datetime


class MessageOut(BaseModel):
    """One saved message."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    role: MessageRole
    content: str
    mode: ChatMode
    created_at: datetime
    sources: list[SourceOut] = Field(default_factory=list)

    @classmethod
    def of(cls, message: Message) -> "MessageOut":
        """A saved message, with its sources read back from JSON."""
        sources = _SOURCES.validate_json(message.sources_json) if message.sources_json else []
        return cls.model_validate(message).model_copy(update={"sources": sources})


_SOURCES = TypeAdapter(list[SourceOut])


class ConversationDetail(ConversationOut):
    """A conversation with all its messages and the file it answers from (if any)."""

    messages: list[MessageOut]
    active_file: FileInfo | None = None

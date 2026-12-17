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
    # Start the chat inside this project, with the project's default role.
    folder_id: str | None = None


class ConversationOut(BaseModel):
    """A conversation without its messages."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    pinned: bool
    folder_id: str | None
    role_id: str | None = None
    created_at: datetime
    updated_at: datetime


class ConversationUpdate(BaseModel):
    """PATCH /api/conversations/{id} body. Only the fields sent are changed."""

    title: str | None = Field(default=None, min_length=1, max_length=MAX_TITLE_LENGTH)
    pinned: bool | None = None
    # null moves the chat out of its folder, so "not sent" and "null" differ (see fields_set).
    folder_id: str | None = None
    role_id: str | None = None  # null = back to Tutor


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
    """A conversation with all its messages and the files it answers from (none = General)."""

    messages: list[MessageOut]
    files: list[FileInfo] = Field(default_factory=list)

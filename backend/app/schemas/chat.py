"""Shapes for POST /api/chat (the response is a server-sent event stream)."""

from pydantic import BaseModel, Field

from app.core.constants import MAX_CHAT_MESSAGE_CHARS, SOURCE_SNIPPET_CHARS
from app.domain.models import ScoredChunk


class ChatRequest(BaseModel):
    """One user message for a conversation."""

    conversation_id: str = Field(min_length=1)
    message: str = Field(min_length=1, max_length=MAX_CHAT_MESSAGE_CHARS)


class SourceOut(BaseModel):
    """One passage an answer came from (SSE `sources` event, and saved with the message)."""

    page: int
    chunk_index: int
    score: float
    snippet: str

    @classmethod
    def of(cls, passage: ScoredChunk) -> "SourceOut":
        """The shown part of a retrieved passage."""
        chunk = passage.chunk
        return cls(
            page=chunk.page,
            chunk_index=chunk.chunk_index,
            score=round(passage.score, 3),
            snippet=chunk.text[:SOURCE_SNIPPET_CHARS],
        )

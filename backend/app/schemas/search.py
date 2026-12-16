"""Response shape for GET /api/search."""

from datetime import datetime

from pydantic import BaseModel

from app.domain.enums import MessageRole


class SearchHit(BaseModel):
    """One message that contains every searched word."""

    conversation_id: str
    conversation_title: str
    message_id: str
    role: MessageRole
    snippet: str  # the text around the first match, with "…" where it was cut
    created_at: datetime


class SearchResponse(BaseModel):
    """Matches, newest first. `has_more` when the list was cut at the limit."""

    hits: list[SearchHit]
    has_more: bool

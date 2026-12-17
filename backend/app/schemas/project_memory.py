"""Request/response shapes for /api/folders/{id}/memory: what a project remembers."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import PROJECT_FACT_MAX_CHARS


class FactIn(BaseModel):
    """POST body: a fact the user adds by hand."""

    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=PROJECT_FACT_MAX_CHARS)


class FactUpdate(BaseModel):
    """PATCH body: new text and/or pinned (only the fields sent change)."""

    model_config = ConfigDict(extra="forbid")

    text: str | None = Field(default=None, min_length=1, max_length=PROJECT_FACT_MAX_CHARS)
    pinned: bool | None = None


class FactOut(BaseModel):
    """One remembered fact and the chat it came from."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    text: str
    pinned: bool
    source_conversation_id: str | None
    created_at: datetime

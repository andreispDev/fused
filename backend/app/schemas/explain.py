"""Shapes for POST /api/explain."""

from pydantic import BaseModel, Field

from app.core.constants import EXPLAIN_CONTEXT_MAX_CHARS, EXPLAIN_TERM_MAX_CHARS


class ExplainIn(BaseModel):
    """A highlighted word or phrase, and the text around it."""

    term: str = Field(min_length=1, max_length=EXPLAIN_TERM_MAX_CHARS)
    context: str = Field(default="", max_length=EXPLAIN_CONTEXT_MAX_CHARS)


class ExplainOut(BaseModel):
    """A short Markdown explanation."""

    explanation: str

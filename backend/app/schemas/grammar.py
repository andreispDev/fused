"""POST /api/grammar/check request and response."""

from pydantic import BaseModel, Field

from app.core.constants import (
    MAX_CHAT_MESSAGE_CHARS,
    MAX_GRAMMAR_EXPLAIN_CHANGES,
    REWRITE_MAX_CHARS,
)
from app.domain.enums import RewriteStyle
from app.domain.models import GrammarIssue


class GrammarCheckIn(BaseModel):
    """The text in the chat input."""

    text: str = Field(max_length=MAX_CHAT_MESSAGE_CHARS)


class GrammarIssueOut(BaseModel):
    """One fix: replace text[start:end] (== original) with suggestion."""

    original: str
    suggestion: str
    reason: str
    start: int
    end: int

    @classmethod
    def of(cls, issue: GrammarIssue) -> "GrammarIssueOut":
        """From the domain issue."""
        return cls(
            original=issue.original,
            suggestion=issue.suggestion,
            reason=issue.reason,
            start=issue.start,
            end=issue.end,
        )


class GrammarCheckOut(BaseModel):
    """enabled=False: grammar is off, or the text is not English (language says which).

    corrected=None with enabled=True: the text is too short to check yet.
    """

    enabled: bool
    language: str | None = None
    corrected: str | None = None
    issues: list[GrammarIssueOut] = []


class GrammarChangeIn(BaseModel):
    """One fix to explain: these words became those."""

    original: str = Field(max_length=MAX_CHAT_MESSAGE_CHARS)
    suggestion: str = Field(max_length=MAX_CHAT_MESSAGE_CHARS)


class GrammarExplainIn(BaseModel):
    """POST /api/grammar/explain: the corrected text and the fixes the check found."""

    corrected: str = Field(max_length=MAX_CHAT_MESSAGE_CHARS)
    changes: list[GrammarChangeIn] = Field(min_length=1, max_length=MAX_GRAMMAR_EXPLAIN_CHANGES)


class GrammarExplainOut(BaseModel):
    """One plain-words reason per change, in the same order."""

    reasons: list[str]


class RewriteIn(BaseModel):
    """The text in the chat input, to say in better ways."""

    text: str = Field(min_length=1, max_length=REWRITE_MAX_CHARS)


class RewriteOut(BaseModel):
    """One better way to say the text."""

    style: RewriteStyle
    text: str


class RewritesOut(BaseModel):
    """enabled=False: grammar is off, or the text is not English. Empty list: none this time."""

    enabled: bool
    rewrites: list[RewriteOut] = []

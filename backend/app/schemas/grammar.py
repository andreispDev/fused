"""POST /api/grammar/check request and response."""

from pydantic import BaseModel, Field

from app.core.constants import MAX_CHAT_MESSAGE_CHARS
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

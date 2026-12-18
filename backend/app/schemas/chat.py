"""Shapes for POST /api/chat (the response is a server-sent event stream)."""

from collections.abc import Collection, Mapping

from pydantic import BaseModel, Field

from app.core.constants import MAX_CHAT_MESSAGE_CHARS, SOURCE_SNIPPET_CHARS
from app.domain.enums import (
    AnswerFormat,
    AnswerLanguage,
    AnswerLength,
    ClarityExtra,
    ExplanationLevel,
    ScenarioTheme,
)
from app.domain.models import ScoredChunk


class ChatRequest(BaseModel):
    """One user message for a conversation."""

    conversation_id: str = Field(min_length=1)
    message: str = Field(min_length=1, max_length=MAX_CHAT_MESSAGE_CHARS)
    # This chat's choice above the input; None = the level and theme from Settings.
    level: ExplanationLevel | None = None
    theme: ScenarioTheme | None = None
    answer_format: AnswerFormat | None = None  # lesson sections, a plain reply, or let AI pick
    language: AnswerLanguage | None = None  # e.g. Tagalog, or English with a Tagalog scenario
    length: AnswerLength | None = None  # short, medium or elaborated
    # "Explain simpler": the same question again, one level easier, with a new analogy.
    simpler: bool = False
    # "Make it clearer": the same question again with what the reader ticked (table, scenario...).
    extras: list[ClarityExtra] = Field(default_factory=list, max_length=len(ClarityExtra))
    # Answer from this one file of the chat only (e.g. "Summarize" on one file); None = all.
    file_id: str | None = None


class FollowUpsRequest(BaseModel):
    """POST /api/chat/follow-ups body."""

    conversation_id: str = Field(min_length=1)


class FollowUpsResponse(BaseModel):
    """Up to 3 "Ask next" questions (none if turned off or the model failed)."""

    questions: list[str]


class SourceOut(BaseModel):
    """One passage an answer came from (SSE `sources` event, and saved with the message)."""

    page: int
    chunk_index: int
    score: float
    snippet: str
    # Which file it is from (None in answers saved before a chat could hold several files).
    file_id: str | None = None
    file_name: str | None = None
    line: int | None = None  # a linked-folder text file: the first line of the passage's block

    @classmethod
    def of(
        cls,
        passage: ScoredChunk,
        file_names: Mapping[str, str],
        line_files: Collection[str] = (),
    ) -> "SourceOut":
        """The shown part of a retrieved passage, with its file's name (and line, for code)."""
        chunk = passage.chunk
        return cls(
            line=chunk.page if chunk.file_id in line_files else None,
            file_id=chunk.file_id,
            file_name=file_names.get(chunk.file_id),
            page=chunk.page,
            chunk_index=chunk.chunk_index,
            score=round(passage.score, 3),
            snippet=chunk.text[:SOURCE_SNIPPET_CHARS],
        )

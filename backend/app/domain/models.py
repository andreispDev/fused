"""Plain data shapes shared by services and providers. No framework imports."""

from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any
from uuid import uuid4

from app.domain.enums import (
    AnswerFormat,
    ChatMode,
    FileStatus,
    MessageRole,
    Repeat,
    RoleBase,
    StreamEventType,
)

ENGLISH_CODE = "en"


def new_id() -> str:
    """A new random id for a stored record."""
    return uuid4().hex


def utc_now() -> datetime:
    """The current time in UTC (timezone-aware)."""
    return datetime.now(UTC)


@dataclass(frozen=True)
class ChatTurn:
    """One message sent to the LLM."""

    role: MessageRole
    content: str
    images: tuple[bytes, ...] = ()  # PNG pictures for a vision model


@dataclass(frozen=True)
class GenerationOptions:
    """How the LLM should generate: which model, how creative, how much context."""

    model: str
    temperature: float
    num_ctx: int
    keep_alive: str | int
    json_mode: bool = False
    max_tokens: int | None = None


@dataclass(frozen=True)
class Conversation:
    """A saved chat."""

    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    pinned: bool = False
    folder_id: str | None = None
    role_id: str | None = None  # None = the Tutor role


@dataclass(frozen=True)
class Role:
    """A saved way of working: a built-in base plus the user's own instructions."""

    id: str
    name: str
    base: RoleBase
    instructions: str = ""
    answer_format: AnswerFormat | None = None  # None = the chat's or the app's setting
    built_in: bool = False
    created_at: datetime | None = None


@dataclass(frozen=True)
class ChatContext:
    """What the chat's role and project add to the prompt."""

    role: RoleBase = RoleBase.TUTOR
    role_instructions: str = ""
    project_instructions: str = ""
    project_facts: tuple[str, ...] = ()
    project_id: str | None = None


NO_CONTEXT = ChatContext()  # a Tutor chat outside any project


@dataclass(frozen=True)
class MemoryFact:
    """One thing a project remembers, e.g. "James Yap is a basketball player"."""

    id: str
    project_id: str
    text: str
    created_at: datetime
    pinned: bool = False  # always given to the model, whatever the question
    source_conversation_id: str | None = None  # the chat it was learned in


@dataclass(frozen=True)
class Folder:
    """A named group of conversations in the sidebar; also a project its chats share."""

    id: str
    name: str
    created_at: datetime
    instructions: str = ""  # what the project is for, sent with every message in it
    default_role_id: str | None = None  # the role new chats in the project start with


@dataclass(frozen=True)
class Message:
    """One saved message inside a conversation."""

    id: str
    conversation_id: str
    role: MessageRole
    content: str
    mode: ChatMode
    created_at: datetime
    sources_json: str | None = None


@dataclass(frozen=True)
class Progress:
    """How far a long job got, e.g. "Summarizing section 3/8…" (done of total steps)."""

    message: str
    done: int
    total: int


@dataclass(frozen=True)
class StreamEvent:
    """One server-sent event: a type and a JSON-ready payload."""

    type: StreamEventType
    data: dict[str, Any]

    @classmethod
    def token(cls, text: str) -> "StreamEvent":
        """A piece of the answer text."""
        return cls(StreamEventType.TOKEN, {"text": text})

    @classmethod
    def error(cls, code: str, message: str) -> "StreamEvent":
        """Something went wrong; the message is safe to show the user."""
        return cls(StreamEventType.ERROR, {"error": code, "message": message})

    @classmethod
    def sources(cls, items: list[dict[str, Any]]) -> "StreamEvent":
        """The file passages the answer came from (Document mode)."""
        return cls(StreamEventType.SOURCES, {"sources": items})

    @classmethod
    def progress(cls, step: Progress) -> "StreamEvent":
        """A long job (a summary) moved one step forward."""
        return cls(
            StreamEventType.PROGRESS,
            {"message": step.message, "done": step.done, "total": step.total},
        )

    @classmethod
    def done(cls, message_id: str | None, title: str | None) -> "StreamEvent":
        """The answer is complete and saved."""
        return cls(StreamEventType.DONE, {"message_id": message_id, "title": title})


@dataclass(frozen=True)
class Page:
    """Text of one page (or section) of a parsed file."""

    number: int
    text: str


@dataclass(frozen=True)
class Chunk:
    """A piece of a file small enough to embed, with where it came from."""

    file_id: str
    page: int
    chunk_index: int
    text: str


@dataclass(frozen=True)
class ScoredChunk:
    """A retrieved chunk and how similar it is to the query (0..1, higher is closer)."""

    chunk: Chunk
    score: float


@dataclass(frozen=True)
class DetectedLanguage:
    """Result of language detection."""

    code: str
    confidence: float

    def is_english(self, min_confidence: float) -> bool:
        """True when the text is English and the detector is sure enough."""
        return self.code == ENGLISH_CODE and self.confidence >= min_confidence


@dataclass(frozen=True)
class GrammarSuggestion:
    """One fix the grammar model proposed, before it is located in the text."""

    original: str
    suggestion: str
    reason: str


@dataclass(frozen=True)
class GrammarIssue:
    """One suggested correction inside the user's text, at text[start:end]."""

    original: str
    suggestion: str
    reason: str
    start: int
    end: int


@dataclass(frozen=True)
class GrammarResult:
    """What the grammar model returned: the corrected text and its suggestions."""

    corrected: str
    suggestions: list[GrammarSuggestion] = field(default_factory=list)


@dataclass(frozen=True)
class FileRecord:
    """An uploaded file and how far its indexing got."""

    id: str
    original_name: str
    extension: str
    mime: str
    size_bytes: int
    status: FileStatus
    created_at: datetime
    page_count: int = 0
    chunk_count: int = 0
    error_msg: str | None = None
    conversation_id: str | None = None  # the chat it belongs to
    project_id: str | None = None  # or the project (folder) whose Reader chats share it
    content_hash: str = ""  # SHA-256 of the bytes, to spot the same file twice
    # A file of the project's linked folder: its path there (it is read in place, never copied).
    folder_path: str | None = None
    folder_stamp: str = ""  # size and modified time when indexed, to spot a changed file


@dataclass(frozen=True)
class Note:
    """A Markdown note in a project."""

    id: str
    project_id: str
    title: str
    body: str
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class Task:
    """A to-do in a project, with an optional due date and reminder."""

    id: str
    project_id: str
    title: str
    created_at: datetime
    done: bool = False
    due_date: date | None = None
    remind_at: datetime | None = None  # UTC
    repeat: Repeat = Repeat.NONE
    reminded: bool = False  # the reminder at `remind_at` was shown
    reminder_missed: bool = False  # it was shown late (the app was closed at that time)

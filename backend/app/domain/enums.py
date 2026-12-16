"""Fixed choices used across the app."""

from enum import StrEnum


class ChatMode(StrEnum):
    """Which answerer handles a message."""

    GENERAL = "general"
    DOCUMENT = "document"


class MessageRole(StrEnum):
    """Who wrote a chat message."""

    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class FileStatus(StrEnum):
    """Lifecycle of an uploaded file."""

    UPLOADED = "uploaded"
    PARSING = "parsing"
    INDEXING = "indexing"
    READY = "ready"
    ERROR = "error"


class ExplanationLevel(StrEnum):
    """How basic the answer language is."""

    SIMPLE = "simple"
    STANDARD = "standard"
    EXPERT = "expert"


class AnswerLength(StrEnum):
    """How long explanations are."""

    SHORT = "short"
    MEDIUM = "medium"
    DETAILED = "detailed"


class StreamEventType(StrEnum):
    """Server-sent event names used by streaming endpoints."""

    TOKEN = "token"
    SOURCES = "sources"
    PROGRESS = "progress"
    DONE = "done"
    ERROR = "error"


class ScenarioTheme(StrEnum):
    """Where the real-life analogies come from."""

    AUTO = "auto"
    BASKETBALL = "basketball"
    GAMING = "gaming"
    COOKING = "cooking"
    SCHOOL = "school"
    EVERYDAY = "everyday"
    CUSTOM = "custom"


class DocumentTask(StrEnum):
    """Whole-document jobs in Document mode (anything else is a question)."""

    SUMMARY = "summary"
    KEY_POINTS = "key_points"
    TABLES = "tables"


class SummaryStyle(StrEnum):
    """How a document summary is written."""

    SHORT = "short"
    DETAILED = "detailed"
    BULLETS = "bullets"


class GrammarStrictness(StrEnum):
    """What the grammar pane corrects."""

    BASIC = "basic"  # grammar and spelling
    FULL = "full"  # also style, clarity and word choice


class EnglishVariant(StrEnum):
    """Which spelling and usage rules count as correct."""

    US = "us"
    UK = "uk"
    PH = "ph"

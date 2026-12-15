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


class ScenarioTheme(StrEnum):
    """Where the real-life analogies come from."""

    AUTO = "auto"
    BASKETBALL = "basketball"
    GAMING = "gaming"
    COOKING = "cooking"
    SCHOOL = "school"
    EVERYDAY = "everyday"
    CUSTOM = "custom"

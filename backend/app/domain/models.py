"""Plain data shapes shared by services and providers. No framework imports."""

from dataclasses import dataclass, field

from app.domain.enums import MessageRole

ENGLISH_CODE = "en"


@dataclass(frozen=True)
class ChatTurn:
    """One message sent to the LLM."""

    role: MessageRole
    content: str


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
class GrammarOptions:
    """How strict the grammar check should be."""

    english_variant: str
    full_check: bool


@dataclass(frozen=True)
class GrammarIssue:
    """One suggested correction inside the user's text."""

    original: str
    suggestion: str
    reason: str
    start: int
    end: int


@dataclass(frozen=True)
class GrammarResult:
    """The corrected text and the list of issues found."""

    corrected: str
    issues: list[GrammarIssue] = field(default_factory=list)

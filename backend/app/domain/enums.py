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

    def simpler(self) -> "ExplanationLevel":
        """The next easier level, for "Explain simpler"."""
        return ExplanationLevel(_SIMPLER[self.value])


# One step down for "Explain simpler" (the simplest level stays where it is).
_SIMPLER = {"expert": "standard", "standard": "simple", "simple": "simple"}


class AnswerFormat(StrEnum):
    """Whether answers use the lesson sections (ANSWER_STYLE) or read like a normal chat."""

    AUTO = "auto"  # the model decides: a chat reply for small talk, a lesson for real questions
    LESSON = "lesson"  # always the full teaching format
    PLAIN = "plain"  # always a normal conversational reply


class RewriteStyle(StrEnum):
    """The three "better ways to say it" offered in the grammar pane."""

    FLUENT = "fluent"  # sounds natural, like a native speaker
    STANDARD = "standard"  # clear, correct, neutral
    PROFESSIONAL = "professional"  # polished, for work or school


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


class AnswerLanguage(StrEnum):
    """Which language answers are written in."""

    AUTO = "auto"  # the same language as the question
    ENGLISH = "english"
    FILIPINO = "filipino"
    TAGLISH = "taglish"
    SCENARIO_FILIPINO = "scenario_filipino"  # English, but the real-life scenario in Tagalog


class GrammarTone(StrEnum):
    """An optional tone the grammar pane nudges the text towards."""

    OFF = "off"
    FORMAL = "formal"
    CASUAL = "casual"
    FRIENDLY = "friendly"


class GrammarCheckMode(StrEnum):
    """When the grammar pane checks the text."""

    TYPING = "typing"  # after a pause in typing
    BUTTON = "button"  # when the user presses "Check"
    BEFORE_SEND = "before_send"  # the first Enter checks, the second sends


class UsageKind(StrEnum):
    """What a model call was for, on the dashboard."""

    ANSWER = "answer"  # a streamed chat answer
    HELPER = "helper"  # titles, follow-ups, summaries, rewrites
    GRAMMAR = "grammar"  # a grammar check that reached the model (not a cached one)


class ClarityExtra(StrEnum):
    """What the reader ticked under an answer to have it explained again more clearly."""

    SCENARIO = "scenario"  # a real-life scenario
    TABLE = "table"  # a table that puts the facts side by side
    STEPS = "steps"  # numbered steps
    EXAMPLES = "examples"  # a few concrete examples
    QUIZ = "quiz"  # a few questions to test yourself


class RoleBase(StrEnum):
    """What a chat is for. Every role, built in or copied, is one of these underneath."""

    TUTOR = "tutor"  # teaches, in the answer style (the default)
    READER = "reader"  # answers only from files
    WRITER = "writer"  # writes letters, emails and documents
    REVIEWER = "reviewer"  # checks text or code for problems


class Repeat(StrEnum):
    """How often a task's reminder comes back."""

    NONE = "none"
    DAILY = "daily"
    WEEKLY = "weekly"

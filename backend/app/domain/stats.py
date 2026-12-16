"""Numbers for the dashboard: model usage, app counts, system load. No framework imports."""

from dataclasses import dataclass
from datetime import date, datetime

from app.domain.enums import UsageKind


@dataclass(frozen=True)
class GenerationStats:
    """What one model call cost, as Ollama reports it in its last reply chunk."""

    kind: UsageKind
    model: str
    prompt_tokens: int
    output_tokens: int
    eval_ms: int  # time spent writing the output tokens
    total_ms: int  # including loading the model and reading the prompt
    created_at: datetime


@dataclass(frozen=True)
class ModelUsage:
    """All calls to one model added up."""

    model: str
    calls: int
    prompt_tokens: int
    output_tokens: int
    eval_ms: int


@dataclass(frozen=True)
class AppCounts:
    """How much is stored in the app."""

    conversations: int
    folders: int
    files: int
    questions: int
    answers: int


@dataclass(frozen=True)
class DayCount:
    """Messages sent on one day."""

    day: date
    count: int


@dataclass(frozen=True)
class SystemStats:
    """This computer right now. Sizes in bytes."""

    cpu_percent: float
    memory_used: int
    memory_total: int
    disk_used: int
    disk_total: int
    app_memory: int  # this backend process


@dataclass(frozen=True)
class InstalledModel:
    """A model pulled into Ollama."""

    name: str
    size_bytes: int


@dataclass(frozen=True)
class LoadedModel:
    """A model Ollama has in memory now."""

    name: str
    size_bytes: int
    vram_bytes: int
    expires_at: datetime | None

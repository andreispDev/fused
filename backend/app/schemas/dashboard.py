"""Response shapes for /api/dashboard."""

from datetime import date, datetime

from pydantic import BaseModel


class DayCountOut(BaseModel):
    """Questions asked on one day (the computer's local date)."""

    day: date
    count: int


class ModelUsageOut(BaseModel):
    """Totals for one model."""

    model: str
    calls: int
    prompt_tokens: int
    output_tokens: int
    tokens_per_second: float | None  # None until the model has written something


class UsageOut(BaseModel):
    """GET /api/dashboard/usage."""

    conversations: int
    folders: int
    files: int
    questions: int
    answers: int
    grammar_checks: int
    questions_per_day: list[DayCountOut]
    models: list[ModelUsageOut]


class InstalledModelOut(BaseModel):
    """A pulled model."""

    name: str
    size_bytes: int


class LoadedModelOut(BaseModel):
    """A model in memory now."""

    name: str
    size_bytes: int
    vram_bytes: int
    expires_at: datetime | None


class OllamaStatusOut(BaseModel):
    """Ollama's side of the dashboard."""

    reachable: bool
    installed: list[InstalledModelOut]
    loaded: list[LoadedModelOut]


class SystemOut(BaseModel):
    """GET /api/dashboard/system: this computer now. Sizes in bytes."""

    cpu_percent: float
    memory_used: int
    memory_total: int
    disk_used: int
    disk_total: int
    app_memory: int
    ollama: OllamaStatusOut

"""User settings with defaults (PROJECT_PLAN.md section 5b). The single source of defaults.

Phase 1 holds the groups that chat needs; later phases add groups here.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import OLLAMA_KEEP_ALIVE_FOREVER
from app.domain.enums import (
    AnswerLength,
    EnglishVariant,
    ExplanationLevel,
    GrammarStrictness,
    ScenarioTheme,
    SummaryStyle,
)
from app.domain.models import GenerationOptions

KeepAlive = Literal["1m", "5m", "30m", "always"]
ContextWindow = Literal[2048, 4096, 8192, 16384]
ChunkSize = Literal[500, 800, 1200]


class LearningSettings(BaseModel):
    """How answers are explained."""

    model_config = ConfigDict(extra="forbid")

    level: ExplanationLevel = ExplanationLevel.SIMPLE
    theme: ScenarioTheme = ScenarioTheme.AUTO
    custom_theme: str = Field(default="", max_length=80)
    length: AnswerLength = AnswerLength.MEDIUM
    quiz: bool = True


class ModelSettings(BaseModel):
    """Which Ollama model is used and how."""

    model_config = ConfigDict(extra="forbid")

    chat_model: str = Field(default="qwen3:4b-instruct", min_length=1)
    general_temperature: float = Field(default=0.6, ge=0.0, le=1.0)
    # Low: in Document mode the model should copy facts from the file, not get creative.
    doc_temperature: float = Field(default=0.1, ge=0.0, le=1.0)
    memory_messages: int = Field(default=12, ge=4, le=30)
    num_ctx: ContextWindow = 8192
    # Long enough that the model is still loaded between questions (reloading takes seconds).
    keep_alive: KeepAlive = "30m"

    def generation_options(self, temperature: float) -> GenerationOptions:
        """Options for one LLM call with this model."""
        keep_alive = OLLAMA_KEEP_ALIVE_FOREVER if self.keep_alive == "always" else self.keep_alive
        return GenerationOptions(
            model=self.chat_model,
            temperature=temperature,
            num_ctx=self.num_ctx,
            keep_alive=keep_alive,
        )


class DocumentSettings(BaseModel):
    """How imported files are indexed and how strictly answers stick to them."""

    model_config = ConfigDict(extra="forbid")

    # Relevance threshold (cosine similarity). Below it the app refuses without asking the LLM.
    # Relaxed 0.35 / Normal 0.45 / Strict 0.6. Off-topic questions score about 0.4.
    threshold: float = Field(default=0.45, ge=0.2, le=0.8)
    # How many passages of the file the model reads per question.
    top_k: int = Field(default=5, ge=3, le=10)
    # How "Summarize" writes the summary ("Key points" always uses bullets).
    summary_style: SummaryStyle = SummaryStyle.DETAILED
    # Tokens per chunk. A change applies to files uploaded afterwards.
    chunk_size: ChunkSize = 800


class GrammarSettings(BaseModel):
    """The grammar pane (English only)."""

    model_config = ConfigDict(extra="forbid")

    enabled: bool = True
    # Wait this long after the last keystroke before checking, so typing never feels slow.
    delay_ms: int = Field(default=600, ge=300, le=1500)
    strictness: GrammarStrictness = GrammarStrictness.BASIC
    english_variant: EnglishVariant = EnglishVariant.US


class UserSettings(BaseModel):
    """All user settings. Every field has a default, so the app works with no setup."""

    model_config = ConfigDict(extra="forbid")

    learning: LearningSettings = Field(default_factory=LearningSettings)
    model: ModelSettings = Field(default_factory=ModelSettings)
    document: DocumentSettings = Field(default_factory=DocumentSettings)
    grammar: GrammarSettings = Field(default_factory=GrammarSettings)

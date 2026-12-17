"""User settings with defaults (PROJECT_PLAN.md section 5b). The single source of defaults."""

from dataclasses import replace
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import (
    CLOUD_MODEL_PREFIX,
    DEFAULT_CHAT_MODEL,
    EMBEDDING_MODEL,
    MAX_DICTIONARY_WORD_CHARS,
    MAX_DICTIONARY_WORDS,
    OLLAMA_KEEP_ALIVE_FOREVER,
    VISION_MAX_TOKENS,
    VISION_MODEL,
    VISION_TEMPERATURE,
)
from app.domain.enums import (
    AnswerFormat,
    AnswerLanguage,
    AnswerLength,
    EnglishVariant,
    ExplanationLevel,
    GrammarCheckMode,
    GrammarStrictness,
    GrammarTone,
    ScenarioTheme,
    SummaryStyle,
)
from app.domain.models import GenerationOptions

KeepAlive = Literal["1m", "5m", "30m", "always"]
ContextWindow = Literal[2048, 4096, 8192, 16384]
ChunkSize = Literal[500, 800, 1200]
AutoDeleteDays = Literal[0, 1, 7, 30]  # 0 = never
DictionaryWord = Annotated[str, Field(min_length=1, max_length=MAX_DICTIONARY_WORD_CHARS)]


class LearningSettings(BaseModel):
    """How answers are explained."""

    model_config = ConfigDict(extra="forbid")

    level: ExplanationLevel = ExplanationLevel.SIMPLE
    theme: ScenarioTheme = ScenarioTheme.AUTO
    custom_theme: str = Field(default="", max_length=80)
    length: AnswerLength = AnswerLength.MEDIUM
    answer_format: AnswerFormat = AnswerFormat.AUTO
    always_scenario: bool = True
    outline: bool = True
    quiz: bool = True
    glossary: bool = False
    answer_language: AnswerLanguage = AnswerLanguage.AUTO
    follow_ups: bool = True
    explain_simpler: bool = True
    emoji_headers: bool = False  # the app is black, white and gray: no colorful emojis


def is_cloud_model(model: str) -> bool:
    """True for a Claude model (sent to Anthropic), False for a local Ollama model."""
    return model.startswith(CLOUD_MODEL_PREFIX)


class ModelSettings(BaseModel):
    """Which Ollama model is used and how."""

    model_config = ConfigDict(extra="forbid")

    chat_model: str = Field(default=DEFAULT_CHAT_MODEL, min_length=1)
    # Opt-in: lets Claude models (Anthropic, over the internet) be picked as the chat model.
    cloud_models: bool = False
    grammar_model: str = ""  # empty = the chat model (one model in memory is faster)
    # Changing it re-indexes every file: vectors of different models can't be compared.
    embedding_model: str = Field(default=EMBEDDING_MODEL, min_length=1)
    # Reads pictures and scanned PDF pages (Ollama models with vision, e.g. qwen2.5vl).
    vision_model: str = Field(default=VISION_MODEL, min_length=1)
    general_temperature: float = Field(default=0.6, ge=0.0, le=1.0)
    # Low: in Document mode the model should copy facts from the file, not get creative.
    doc_temperature: float = Field(default=0.1, ge=0.0, le=1.0)
    memory_messages: int = Field(default=12, ge=4, le=30)
    # Facts the user tells about themselves (name, job, likes) are kept for every new chat.
    remember_me: bool = True
    # 4096: on a 4 GB graphics card the model then mostly fits in its memory. Measured with
    # qwen3:4b-instruct on an RTX 2050: first word 0.5 s instead of 9 s, a lesson in 37 s, not 62 s.
    num_ctx: ContextWindow = 4096
    # Long enough that the model is still loaded between questions (reloading takes seconds).
    keep_alive: KeepAlive = "30m"
    stream: bool = True  # off: the answer appears all at once when it is done

    def generation_options(self, temperature: float) -> GenerationOptions:
        """Options for one LLM call with this model."""
        return self._options(self.chat_model, temperature)

    def grammar_options(self, temperature: float) -> GenerationOptions:
        """Options for a grammar check (JSON reply, grammar model).

        Grammar runs while the user types, so it stays local even when chat uses Claude.
        """
        local_chat = DEFAULT_CHAT_MODEL if is_cloud_model(self.chat_model) else self.chat_model
        options = self._options(self.grammar_model or local_chat, temperature)
        return replace(options, json_mode=True)

    def vision_options(self) -> GenerationOptions:
        """Options for reading one picture (vision model, a long enough reply)."""
        options = self._options(self.vision_model, VISION_TEMPERATURE)
        return replace(options, max_tokens=VISION_MAX_TOKENS)

    def _options(self, model: str, temperature: float) -> GenerationOptions:
        keep_alive = OLLAMA_KEEP_ALIVE_FOREVER if self.keep_alive == "always" else self.keep_alive
        return GenerationOptions(
            model=model,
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
    # Tokens per chunk. Changing it re-indexes every file.
    chunk_size: ChunkSize = 800
    show_sources: bool = True
    # The analogy section of document answers (always labeled "not from the document").
    analogies: bool = True
    auto_delete_days: AutoDeleteDays = 0
    # Total size of the files one chat can hold (each file also has MAX_UPLOAD_MB).
    max_chat_files_mb: int = Field(default=200, ge=25, le=1000)


class GrammarSettings(BaseModel):
    """The grammar pane (English only)."""

    model_config = ConfigDict(extra="forbid")

    enabled: bool = True
    # Wait this long after the last keystroke before checking, so typing never feels slow.
    delay_ms: int = Field(default=600, ge=300, le=1500)
    strictness: GrammarStrictness = GrammarStrictness.BASIC
    english_variant: EnglishVariant = EnglishVariant.US
    check_mode: GrammarCheckMode = GrammarCheckMode.TYPING
    tone: GrammarTone = GrammarTone.OFF
    explain: bool = True  # a one-line "why" for each fix
    check_answers: bool = False  # a "Check grammar" button on AI answers
    # Names, slang and other words the checker must leave alone.
    dictionary: list[DictionaryWord] = Field(default_factory=list, max_length=MAX_DICTIONARY_WORDS)


FontSize = Literal["small", "medium", "large", "xlarge"]


class AppearanceSettings(BaseModel):
    """How the app looks and reads (the light/dark theme is kept by the browser)."""

    model_config = ConfigDict(extra="forbid")

    font_size: FontSize = "medium"
    reading_font: Literal["default", "dyslexic"] = "default"
    line_spacing: Literal["normal", "relaxed"] = "relaxed"
    grammar_pane: Literal["right", "bottom", "hidden"] = "right"
    read_aloud: bool = False


class UserSettings(BaseModel):
    """All user settings. Every field has a default, so the app works with no setup."""

    model_config = ConfigDict(extra="forbid")

    learning: LearningSettings = Field(default_factory=LearningSettings)
    model: ModelSettings = Field(default_factory=ModelSettings)
    document: DocumentSettings = Field(default_factory=DocumentSettings)
    grammar: GrammarSettings = Field(default_factory=GrammarSettings)
    appearance: AppearanceSettings = Field(default_factory=AppearanceSettings)

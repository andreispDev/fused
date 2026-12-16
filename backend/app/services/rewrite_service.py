"""Grammar pane: fluent, standard and professional versions of the user's text (one JSON call)."""

import hashlib
import logging
import re
from dataclasses import replace

from pydantic import BaseModel, ValidationError

from app.core.constants import GRAMMAR_MIN_CONFIDENCE, REWRITE_MAX_TOKENS, REWRITE_TEMPERATURE
from app.core.errors import AppError
from app.domain.enums import RewriteStyle
from app.domain.interfaces import LLM, LanguageDetector
from app.domain.models import ENGLISH_CODE
from app.prompts.builder import PromptBuilder
from app.schemas.grammar import RewriteOut, RewritesOut
from app.schemas.settings import UserSettings
from app.services.lru_cache import LruCache
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)

_SPACES = re.compile(r"\s+")


def _same_words(text: str) -> str:
    """Case and spacing ignored: "She go" is still "she go". Punctuation fixes do count."""
    return _SPACES.sub(" ", text.lower()).strip()


class _Reply(BaseModel):
    fluent: str = ""
    standard: str = ""
    professional: str = ""


def clean_rewrites(raw: str, original: str) -> list[RewriteOut]:
    """The versions from the model's JSON, without blanks, repeats or the user's own words.

    A version that only changes capital letters still has the mistakes: drop it.
    """
    try:
        reply = _Reply.model_validate_json(raw)
    except ValidationError:
        return []
    seen = {_same_words(original)}
    rewrites: list[RewriteOut] = []
    for style in RewriteStyle:
        text = getattr(reply, style.value).strip()
        if text and _same_words(text) not in seen:
            seen.add(_same_words(text))
            rewrites.append(RewriteOut(style=style, text=text))
    return rewrites


class RewriteService:
    """Rewrites are nice to have: a failed call shows none instead of an error."""

    def __init__(
        self,
        detector: LanguageDetector,
        llm: LLM,
        settings: SettingsService,
        prompts: PromptBuilder,
        cache: LruCache[RewritesOut],
    ) -> None:
        self._detector = detector
        self._llm = llm
        self._settings = settings
        self._prompts = prompts
        self._cache = cache

    async def rewrite(self, text: str) -> RewritesOut:
        """Better ways to say English text; enabled=False when grammar is off or not English."""
        settings = self._settings.get()
        if not settings.grammar.enabled or not self._is_english(text):
            return RewritesOut(enabled=False)
        key = self._cache_key(text, settings)
        cached = self._cache.get(key)
        if cached:
            return cached
        out = RewritesOut(enabled=True, rewrites=await self._ask(text, settings))
        if out.rewrites:
            self._cache.put(key, out)
        return out

    def _is_english(self, text: str) -> bool:
        language = self._detector.detect(text)
        return language.code == ENGLISH_CODE or language.confidence < GRAMMAR_MIN_CONFIDENCE

    async def _ask(self, text: str, settings: UserSettings) -> list[RewriteOut]:
        messages = self._prompts.rewrite(text, settings.grammar)
        options = replace(
            settings.model.grammar_options(REWRITE_TEMPERATURE), max_tokens=REWRITE_MAX_TOKENS
        )
        try:
            return clean_rewrites(await self._llm.complete(messages, options), text)
        except AppError as exc:
            logger.warning("Could not rewrite the text: %s", exc.message)
            return []

    @staticmethod
    def _cache_key(text: str, settings: UserSettings) -> str:
        model = settings.model.grammar_options(REWRITE_TEMPERATURE).model
        parts = (text, settings.grammar.model_dump_json(), model)
        return hashlib.sha256("\x00".join(parts).encode()).hexdigest()

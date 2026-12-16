"""Grammar pane: English only. Detect the language, ask the model, place each fix in the text."""

import hashlib
import logging
import re
from dataclasses import replace

from app.core.constants import GRAMMAR_MIN_CONFIDENCE, GRAMMAR_MIN_WORDS, GRAMMAR_TEMPERATURE
from app.core.errors import GrammarReplyInvalid
from app.domain.interfaces import GrammarChecker, LanguageDetector
from app.domain.models import ENGLISH_CODE, GrammarIssue, GrammarResult
from app.prompts.builder import PromptBuilder
from app.schemas.grammar import GrammarCheckOut, GrammarIssueOut
from app.schemas.settings import GrammarSettings, UserSettings
from app.services.grammar_offsets import issues_from_correction
from app.services.lru_cache import LruCache
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)

_WORD = re.compile(r"[\w'-]+")


def _changes_a_kept_word(issue: GrammarIssue, kept: set[str]) -> bool:
    """True if the fix touches a personal-dictionary word and doesn't keep it exactly."""
    touched = {word for word in _WORD.findall(issue.original) if word.lower() in kept}
    return bool(touched - set(_WORD.findall(issue.suggestion)))


def _apply_preferences(issues: list[GrammarIssue], grammar: GrammarSettings) -> list[GrammarIssue]:
    """Drop fixes to personal-dictionary words; drop the "why" when it is turned off."""
    kept = {word.lower() for word in grammar.dictionary}
    issues = [issue for issue in issues if not _changes_a_kept_word(issue, kept)]
    return issues if grammar.explain else [replace(issue, reason="") for issue in issues]


class GrammarService:
    """Checks the chat input while the user types (CLAUDE.md hard rule 4)."""

    def __init__(
        self,
        detector: LanguageDetector,
        checker: GrammarChecker,
        settings: SettingsService,
        prompts: PromptBuilder,
        cache: LruCache[GrammarCheckOut],
    ) -> None:
        self._detector = detector
        self._checker = checker
        self._settings = settings
        self._prompts = prompts
        self._cache = cache

    async def check(self, text: str) -> GrammarCheckOut:
        """Corrections for English text; enabled=False for other languages or when turned off."""
        settings = self._settings.get()
        if not settings.grammar.enabled:
            return GrammarCheckOut(enabled=False)
        if len(text.split()) < GRAMMAR_MIN_WORDS:
            return GrammarCheckOut(enabled=True)
        language = self._detector.detect(text)
        if language.code != ENGLISH_CODE and language.confidence >= GRAMMAR_MIN_CONFIDENCE:
            return GrammarCheckOut(enabled=False, language=language.code)
        key = self._cache_key(text, settings)
        cached = self._cache.get(key)
        if cached:
            return cached
        return await self._check_english(text, key, settings)

    async def _check_english(self, text: str, key: str, settings: UserSettings) -> GrammarCheckOut:
        result = await self._ask(text, settings)
        located = issues_from_correction(text, result.corrected, result.suggestions)
        issues = [GrammarIssueOut.of(i) for i in _apply_preferences(located, settings.grammar)]
        out = GrammarCheckOut(
            enabled=True, language=ENGLISH_CODE, corrected=result.corrected, issues=issues
        )
        if result.corrected or issues:  # don't cache the empty fallback of a bad reply
            self._cache.put(key, out)
        return out

    async def _ask(self, text: str, settings: UserSettings) -> GrammarResult:
        """One retry when the reply isn't valid JSON; then no issues rather than an error."""
        messages = self._prompts.grammar(text, settings.grammar)
        options = settings.model.grammar_options(GRAMMAR_TEMPERATURE)
        for _attempt in range(2):
            try:
                return await self._checker.check(messages, options)
            except GrammarReplyInvalid:
                logger.warning("Grammar reply was not valid JSON; retrying once")
        return GrammarResult(corrected="")

    @staticmethod
    def _cache_key(text: str, settings: UserSettings) -> str:
        model = settings.model.grammar_options(GRAMMAR_TEMPERATURE).model
        parts = (text, settings.grammar.model_dump_json(), model)
        return hashlib.sha256("\x00".join(parts).encode()).hexdigest()

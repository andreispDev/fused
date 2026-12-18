"""The "why" of each grammar fix, asked after the check so the fixes show first."""

import hashlib
import logging

from pydantic import BaseModel, ValidationError

from app.core.constants import GRAMMAR_TEMPERATURE, GRAMMAR_UNEXPLAINED_REASON
from app.core.errors import AppError
from app.domain.interfaces import LLM
from app.prompts.builder import PromptBuilder
from app.schemas.grammar import GrammarExplainIn, GrammarExplainOut
from app.services.lru_cache import LruCache
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)


class _Reply(BaseModel):
    """The JSON shape the explain prompt asks for."""

    reasons: list[str]


def fit_reasons(reasons: list[str], count: int) -> list[str]:
    """Exactly one reason per change: blanks and missing ones get the plain fallback."""
    padded = [*reasons[:count], *[""] * (count - len(reasons))]
    return [reason.strip() or GRAMMAR_UNEXPLAINED_REASON for reason in padded]


class GrammarExplainer:
    """Reasons are nice to have: a failed call gives the plain fallback, not an error."""

    def __init__(
        self,
        llm: LLM,
        settings: SettingsService,
        prompts: PromptBuilder,
        cache: LruCache[GrammarExplainOut],
    ) -> None:
        self._llm = llm
        self._settings = settings
        self._prompts = prompts
        self._cache = cache

    async def explain(self, body: GrammarExplainIn) -> GrammarExplainOut:
        """One plain-words reason per change, in the same order."""
        changes = [(change.original, change.suggestion) for change in body.changes]
        key = hashlib.sha256(repr((body.corrected, changes)).encode()).hexdigest()
        cached = self._cache.get(key)
        if cached:
            return cached
        reasons = await self._ask(body.corrected, changes)
        out = GrammarExplainOut(reasons=fit_reasons(reasons, len(changes)))
        if reasons:  # don't cache the fallback of a failed call
            self._cache.put(key, out)
        return out

    async def _ask(self, corrected: str, changes: list[tuple[str, str]]) -> list[str]:
        messages = self._prompts.grammar_explain(corrected, changes)
        options = self._settings.get().model.grammar_options(GRAMMAR_TEMPERATURE)
        try:
            return _Reply.model_validate_json(await self._llm.complete(messages, options)).reasons
        except (AppError, ValidationError) as exc:
            logger.warning("Could not explain the grammar fixes: %s", exc)
            return []

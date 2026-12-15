"""Makes a short title for a new conversation with one quick LLM call."""

import logging
import re
from dataclasses import replace

from app.core.constants import MAX_TITLE_LENGTH, TITLE_MAX_TOKENS, TITLE_TEMPERATURE
from app.core.errors import AppError
from app.domain.interfaces import LLM
from app.prompts.builder import PromptBuilder
from app.schemas.settings import ModelSettings

logger = logging.getLogger(__name__)

_TITLE_PREFIX = re.compile(r"^\s*title\s*:\s*", re.IGNORECASE)
_EDGE_CHARS = " \t\"'`*#."


def clean_title(raw: str) -> str | None:
    """First line of the model's reply, without quotes, 'Title:' or trailing dots."""
    lines = [line for line in raw.strip().splitlines() if line.strip()]
    if not lines:
        return None
    title = _TITLE_PREFIX.sub("", lines[0]).strip(_EDGE_CHARS)
    return title[:MAX_TITLE_LENGTH].strip() or None


class ConversationTitler:
    """Titles are nice to have: any failure just keeps the default title."""

    def __init__(self, llm: LLM, prompts: PromptBuilder) -> None:
        self._llm = llm
        self._prompts = prompts

    async def title_for(self, first_message: str, settings: ModelSettings) -> str | None:
        """A 2-6 word title, or None if the model could not make one."""
        options = replace(
            settings.generation_options(TITLE_TEMPERATURE), max_tokens=TITLE_MAX_TOKENS
        )
        try:
            raw = await self._llm.complete(self._prompts.title(first_message), options)
        except AppError as exc:
            logger.warning("Could not create a title: %s", exc.message)
            return None
        return clean_title(raw)

"""Explains a word or phrase the user highlighted ("React JS" -> what it is, why, an example)."""

import re
from dataclasses import replace

from app.core.constants import EXPLAIN_MAX_TOKENS, EXPLAIN_TEMPERATURE
from app.domain.interfaces import LLM
from app.prompts.builder import PromptBuilder
from app.schemas.explain import ExplainIn, ExplainOut
from app.services.settings_service import SettingsService

# The small model often drops the bold from the labels the prompt asks for.
_PLAIN_LABEL = re.compile(r"^\**(Why it matters|Example)\**:\**", re.MULTILINE)


def bold_labels(text: str) -> str:
    """'Why it matters:' and 'Example:' at a line start, in bold (as the prompt shows them)."""
    return _PLAIN_LABEL.sub(r"**\1:**", text.strip())


class ExplainService:
    """One short model call; errors (Ollama down) reach the user like any other answer."""

    def __init__(self, llm: LLM, settings: SettingsService, prompts: PromptBuilder) -> None:
        self._llm = llm
        self._settings = settings
        self._prompts = prompts

    async def explain(self, request: ExplainIn) -> ExplainOut:
        """The explanation of the highlighted text."""
        settings = self._settings.get()
        term = " ".join(request.term.split())
        messages = self._prompts.explain_term(term, request.context.strip(), settings.learning)
        options = replace(
            settings.model.generation_options(EXPLAIN_TEMPERATURE), max_tokens=EXPLAIN_MAX_TOKENS
        )
        return ExplainOut(explanation=bold_labels(await self._llm.complete(messages, options)))

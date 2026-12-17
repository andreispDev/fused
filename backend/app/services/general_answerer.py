"""Answers from the model's own knowledge, in the teaching style."""

from collections.abc import Callable
from datetime import date

from app.domain.enums import ChatMode, ClarityExtra
from app.domain.interfaces import LLM
from app.domain.models import NO_CONTEXT, ChatContext, ChatTurn
from app.prompts.builder import PromptBuilder
from app.schemas.settings import UserSettings
from app.services.answer import Answer
from app.services.freshness import asks_about_changing_facts
from app.services.token_budget import fit_to_context
from app.services.user_memory import UserMemory


class GeneralAnswerer:
    """General mode: system prompt + recent history -> streamed answer."""

    def __init__(
        self,
        llm: LLM,
        prompts: PromptBuilder,
        today: Callable[[], date],
        memory: UserMemory,
    ) -> None:
        self._llm = llm
        self._prompts = prompts
        self._today = today  # injected, so tests can fix the date
        self._memory = memory

    def answer(
        self,
        history: list[ChatTurn],
        settings: UserSettings,
        *,
        simpler: bool = False,
        extras: tuple[ClarityExtra, ...] = (),
        context: ChatContext = NO_CONTEXT,
    ) -> Answer:
        """Stream the answer to the last user turn in `history`."""
        question = history[-1].content if history else ""
        messages = self._prompts.general(
            history,
            settings.learning,
            self._today(),
            simpler=simpler,
            extras=extras,
            changing_facts=asks_about_changing_facts(question),
            user_facts=tuple(self._memory.facts()) if settings.model.remember_me else (),
            context=context,
        )
        options = settings.model.generation_options(settings.model.general_temperature)
        messages = fit_to_context(messages, options.num_ctx)
        return Answer(self._llm.stream(messages, options), ChatMode.GENERAL)

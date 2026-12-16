"""Answers from the model's own knowledge, in the teaching style."""

from app.domain.enums import ChatMode
from app.domain.interfaces import LLM
from app.domain.models import ChatTurn
from app.prompts.builder import PromptBuilder
from app.schemas.settings import UserSettings
from app.services.answer import Answer


class GeneralAnswerer:
    """General mode: system prompt + recent history -> streamed answer."""

    def __init__(self, llm: LLM, prompts: PromptBuilder) -> None:
        self._llm = llm
        self._prompts = prompts

    def answer(
        self, history: list[ChatTurn], settings: UserSettings, *, simpler: bool = False
    ) -> Answer:
        """Stream the answer to the last user turn in `history`."""
        messages = self._prompts.general(history, settings.learning, simpler=simpler)
        options = settings.model.generation_options(settings.model.general_temperature)
        return Answer(self._llm.stream(messages, options), ChatMode.GENERAL)

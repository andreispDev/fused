"""The three "Ask next" questions under the latest answer (one small JSON call)."""

import logging
from dataclasses import replace

from pydantic import BaseModel, ValidationError

from app.core.constants import (
    FOLLOW_UP_COUNT,
    FOLLOW_UP_MAX_CHARS,
    FOLLOW_UP_MAX_TOKENS,
    FOLLOW_UP_TEMPERATURE,
)
from app.core.errors import AppError
from app.domain.enums import MessageRole
from app.domain.interfaces import LLM, FileRepository
from app.domain.models import ChatTurn
from app.prompts.builder import PromptBuilder
from app.services.chat_history import ChatHistory
from app.services.chat_memory import is_refusal
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)


class _Reply(BaseModel):
    questions: list[str]


def clean_questions(raw: str) -> list[str]:
    """Up to 3 distinct, non-empty questions from the model's JSON; [] if it isn't valid."""
    try:
        questions = _Reply.model_validate_json(raw).questions
    except ValidationError:
        return []
    cleaned = [q.strip() for q in questions if q.strip()]
    unique = list(dict.fromkeys(q[:FOLLOW_UP_MAX_CHARS] for q in cleaned))
    return unique[:FOLLOW_UP_COUNT]


def _is_question_and_answer(turns: list[ChatTurn]) -> bool:
    return [turn.role for turn in turns] == [MessageRole.USER, MessageRole.ASSISTANT]


class FollowUpService:
    """Suggestions are nice to have: any failure just shows none."""

    def __init__(
        self,
        llm: LLM,
        history: ChatHistory,
        files: FileRepository,
        settings: SettingsService,
        prompts: PromptBuilder,
    ) -> None:
        self._llm = llm
        self._files = files
        self._history = history
        self._settings = settings
        self._prompts = prompts

    async def suggest(self, conversation_id: str) -> list[str]:
        """Follow-up questions for the last question and answer of a conversation."""
        conversation = self._history.require(conversation_id)
        settings = self._settings.get()
        turns = self._history.recent_turns(conversation_id, 2)
        if not settings.learning.follow_ups or not _is_question_and_answer(turns):
            return []
        if is_refusal(turns[1]):
            return []  # suggestions would point at things the file doesn't have
        question, answer = turns[0].content, turns[1].content
        messages = self._prompts.follow_ups(
            question, answer, document=bool(self._files.list_for_conversation(conversation.id))
        )
        options = replace(
            settings.model.generation_options(FOLLOW_UP_TEMPERATURE),
            json_mode=True,
            max_tokens=FOLLOW_UP_MAX_TOKENS,
        )
        try:
            return clean_questions(await self._llm.complete(messages, options))
        except AppError as exc:
            logger.warning("Could not suggest follow-ups: %s", exc.message)
            return []

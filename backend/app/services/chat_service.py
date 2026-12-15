"""Handles one user message: save it, stream the answer, save the answer."""

from collections.abc import AsyncIterator

from app.core.constants import DEFAULT_CONVERSATION_TITLE
from app.core.errors import AppError, ConversationNotFound
from app.domain.enums import ChatMode, MessageRole
from app.domain.models import ChatTurn, StreamEvent
from app.schemas.settings import UserSettings
from app.services.chat_history import ChatHistory
from app.services.conversation_titler import ConversationTitler
from app.services.general_answerer import GeneralAnswerer
from app.services.settings_service import SettingsService


class ChatService:
    """Picks the answer mode and runs one chat turn. (Document mode arrives in Phase 3.)"""

    def __init__(
        self,
        history: ChatHistory,
        settings: SettingsService,
        general: GeneralAnswerer,
        titler: ConversationTitler,
    ) -> None:
        self._history = history
        self._settings = settings
        self._general = general
        self._titler = titler

    async def reply(self, conversation_id: str, text: str) -> AsyncIterator[StreamEvent]:
        """Validate and save the question now; return the answer as a stream of events."""
        conversation = self._history.require(conversation_id)
        settings = self._settings.get()
        self._history.save_message(conversation.id, MessageRole.USER, text, ChatMode.GENERAL)
        turns = self._history.recent_turns(conversation.id, settings.model.memory_messages)
        needs_title = conversation.title == DEFAULT_CONVERSATION_TITLE
        return self._stream(conversation.id, turns, settings, needs_title)

    async def _stream(
        self, conversation_id: str, turns: list[ChatTurn], settings: UserSettings, needs_title: bool
    ) -> AsyncIterator[StreamEvent]:
        answer_parts: list[str] = []
        try:
            async for token in self._general.answer(turns, settings).tokens:
                answer_parts.append(token)
                yield StreamEvent.token(token)
        except AppError as exc:
            yield StreamEvent.error(exc.code, exc.message)
            return
        finally:
            # Runs on success, error and Stop (client disconnect), so partial answers are kept.
            message_id = self._save_answer(conversation_id, "".join(answer_parts))
        title = (
            await self._auto_title(conversation_id, turns[-1].content, settings)
            if needs_title
            else None
        )
        yield StreamEvent.done(message_id, title)

    def _save_answer(self, conversation_id: str, answer: str) -> str | None:
        if not answer.strip():
            return None
        try:
            saved = self._history.save_message(
                conversation_id, MessageRole.ASSISTANT, answer, ChatMode.GENERAL
            )
        except ConversationNotFound:
            return None  # the chat was deleted while the answer was streaming
        return saved.id

    async def _auto_title(
        self, conversation_id: str, first_message: str, settings: UserSettings
    ) -> str | None:
        title = await self._titler.title_for(first_message, settings.model)
        if not title:
            return None
        try:
            self._history.set_title(conversation_id, title)
        except ConversationNotFound:
            return None
        return title

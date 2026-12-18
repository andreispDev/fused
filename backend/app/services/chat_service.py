"""Handles one user message: pick the mode, save it, stream the answer, save the answer."""

import json
from collections.abc import AsyncIterator

from app.core.constants import DEFAULT_CONVERSATION_TITLE, NOT_IN_DOCUMENT
from app.core.errors import AppError, ConversationNotFound
from app.domain.enums import ChatMode, MessageRole, RoleBase
from app.domain.models import Progress, Role, StreamEvent
from app.schemas.chat import ChatRequest, SourceOut
from app.schemas.settings import UserSettings
from app.services.answer_router import AnswerRouter, Question
from app.services.chat_context import ChatContextBuilder
from app.services.chat_history import ChatHistory
from app.services.chat_memory import chat_memory
from app.services.conversation_titler import ConversationTitler
from app.services.memory_learner import MemoryLearner, ProjectNote
from app.services.settings_service import SettingsService


def with_chat_choices(settings: UserSettings, request: ChatRequest, role: Role) -> UserSettings:
    """Settings with this chat's choices above the input; "Explain simpler" is one level easier.

    The format picked in the chat wins, then the role's (Writer: plain), then the setting.
    """
    level = request.level or settings.learning.level
    answer_format = request.answer_format or role.answer_format or settings.learning.answer_format
    learning = settings.learning.model_copy(
        update={
            "level": level.simpler() if request.simpler else level,
            "theme": request.theme or settings.learning.theme,
            "answer_format": answer_format,
            "answer_language": request.language or settings.learning.answer_language,
            "length": request.length or settings.learning.length,
        }
    )
    return settings.model_copy(update={"learning": learning})


def _project_note(question: Question) -> ProjectNote | None:
    """Where the question was asked, when its chat is in a project (for project memory)."""
    context = question.context
    if context.project_id is None:
        return None
    return ProjectNote(context.project_id, question.conversation_id, context.project_instructions)


class ChatService:
    """Picks the answer mode and runs one chat turn."""

    def __init__(  # noqa: PLR0913  (the collaborators of one chat turn)
        self,
        history: ChatHistory,
        settings: SettingsService,
        router: AnswerRouter,
        titler: ConversationTitler,
        learner: MemoryLearner,
        context: ChatContextBuilder,
    ) -> None:
        self._history = history
        self._context = context
        self._settings = settings
        self._router = router
        self._titler = titler
        self._learner = learner

    async def reply(self, request: ChatRequest) -> AsyncIterator[StreamEvent]:
        """Validate and save the question now; return the answer as a stream of events."""
        conversation, text = self._history.require(request.conversation_id), request.message
        await self._learner.wait()  # facts from the last message are known before this answer
        role = self._context.role_of(conversation)
        settings = with_chat_choices(self._settings.get(), request, role)
        shared = conversation.folder_id if role.base == RoleBase.READER else None
        files = self._router.ready_files(conversation.id, request.file_id, shared)
        mode = ChatMode.DOCUMENT if files else ChatMode.GENERAL
        self._history.save_message(conversation.id, MessageRole.USER, text, mode)
        history = chat_memory(
            self._history.recent_turns(conversation.id, settings.model.memory_messages)
        )
        needs_title = conversation.title == DEFAULT_CONVERSATION_TITLE
        question = Question(
            conversation.id,
            text,
            history,
            settings,
            files,
            needs_title,
            request.simpler,
            tuple(dict.fromkeys(request.extras)),  # each extra once, in the order ticked
            await self._context.build(conversation, role, text, settings),
            self._router.line_files(shared),
        )
        return self._stream(question)

    async def _stream(self, question: Question) -> AsyncIterator[StreamEvent]:
        parts: list[str] = []
        sources: list[SourceOut] = []
        try:
            answer = await self._router.answer(question)
            sources = [
                SourceOut.of(passage, question.files, question.line_files)
                for passage in answer.sources
            ]
            async for part in answer.tokens:
                if isinstance(part, Progress):
                    yield StreamEvent.progress(part)
                    continue
                parts.append(part)
                yield StreamEvent.token(part)
        except AppError as exc:
            yield StreamEvent.error(exc.code, exc.message)
            return
        finally:
            # Runs on success, error and Stop (client disconnect), so partial answers are kept.
            if "".join(parts).strip() == NOT_IN_DOCUMENT:
                sources = []  # the model found no answer in them: don't show them as sources
            message_id = self._save_answer(question, "".join(parts), sources)
        self._learner.learn_later(question.text, question.settings.model, _project_note(question))
        if sources:
            yield StreamEvent.sources([source.model_dump() for source in sources])
        title = await self._auto_title(question) if question.needs_title else None
        yield StreamEvent.done(message_id, title)

    def _save_answer(self, question: Question, answer: str, sources: list[SourceOut]) -> str | None:
        if not answer.strip():
            return None
        sources_json = json.dumps([s.model_dump() for s in sources]) if sources else None
        try:
            saved = self._history.save_message(
                question.conversation_id, MessageRole.ASSISTANT, answer, question.mode, sources_json
            )
        except ConversationNotFound:
            return None  # the chat was deleted while the answer was streaming
        return saved.id

    async def _auto_title(self, question: Question) -> str | None:
        title = await self._titler.title_for(question.text, question.settings.model)
        if not title:
            return None
        try:
            self._history.set_title(question.conversation_id, title)
        except ConversationNotFound:
            return None
        return title

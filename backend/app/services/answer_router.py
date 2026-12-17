"""Chooses the answer mode for a chat (General or Document) and the answerer for it."""

from collections.abc import Mapping
from dataclasses import dataclass

from app.core.constants import (
    DOCUMENT_EARLIER_QUESTIONS,
    FILE_FAILED_MESSAGE,
    FILE_STILL_INDEXING_MESSAGE,
    READER_NEEDS_FILES_MESSAGE,
)
from app.core.errors import FileNotFound, FileNotReady
from app.domain.enums import ChatMode, ClarityExtra, FileStatus, MessageRole, RoleBase
from app.domain.models import ChatContext, ChatTurn
from app.schemas.settings import UserSettings
from app.services.answer import Answer
from app.services.document_answerer import DocumentAnswerer, DocumentQuestion
from app.services.file_service import FileService
from app.services.general_answerer import GeneralAnswerer
from app.services.intent_classifier import detect_task
from app.services.summary_service import SummaryService


@dataclass(frozen=True)
class Question:
    """Everything one answer needs, decided before streaming starts."""

    conversation_id: str
    text: str
    history: list[ChatTurn]
    settings: UserSettings
    files: Mapping[str, str]  # the ready files to answer from (id -> name); empty = General
    needs_title: bool
    simpler: bool = False  # "Explain simpler"
    extras: tuple[ClarityExtra, ...] = ()  # "Make it clearer"
    context: ChatContext = ChatContext()  # what the chat's role and project add
    line_files: frozenset[str] = frozenset()  # linked-folder text files: sources are lines

    def earlier_questions(self) -> tuple[str, ...]:
        """The user's questions before this one (newest last), for Document-mode follow-ups."""
        asked = [turn.content for turn in self.history[:-1] if turn.role == MessageRole.USER]
        return tuple(asked[-DOCUMENT_EARLIER_QUESTIONS:])

    @property
    def mode(self) -> ChatMode:
        """Document mode when the chat has a ready file, General otherwise."""
        return ChatMode.DOCUMENT if self.files else ChatMode.GENERAL


class AnswerRouter:
    """Document mode (a question or a whole-file job) with a ready file; General without one."""

    def __init__(
        self,
        files: FileService,
        general: GeneralAnswerer,
        document: DocumentAnswerer,
        summaries: SummaryService,
    ) -> None:
        self._files = files
        self._general = general
        self._document = document
        self._summaries = summaries

    def ready_files(
        self, conversation_id: str, only: str | None = None, project_id: str | None = None
    ) -> dict[str, str]:
        """The chat's ready files (id -> name), or only one of them; empty = General mode.

        With `project_id` (a Reader chat in a project), the project's shared files count too.

        Files still being read, or that failed, are left out while others are ready. If none is
        ready, FileNotReady: never fall back to General silently when the chat has files.
        """
        files = self._files.files_of(conversation_id)
        if project_id is not None:
            files += self._files.files_of_project(project_id)
            files += self._files.folder_files_of(project_id)
        if only is not None:
            files = [info for info in files if info.id == only]
            if not files:
                raise FileNotFound(only)
        if not files:
            return {}
        ready = {info.id: info.original_name for info in files if info.status == FileStatus.READY}
        if ready:
            return ready
        failed = all(info.status == FileStatus.ERROR for info in files)
        raise FileNotReady(FILE_FAILED_MESSAGE if failed else FILE_STILL_INDEXING_MESSAGE)

    def line_files(self, project_id: str | None) -> frozenset[str]:
        """Files whose sources are lines (a Reader chat's linked-folder text files)."""
        return self._files.line_files_of(project_id) if project_id else frozenset()

    async def answer(self, question: Question) -> Answer:
        """The answer stream from the right answerer."""
        if not question.files and question.context.role == RoleBase.READER:
            return Answer.fixed(READER_NEEDS_FILES_MESSAGE, ChatMode.GENERAL)  # no LLM call
        if question.files:
            task = detect_task(question.text)
            if task:  # "Summarize", "Key points", "Extract tables": whole files, not top-k
                return await self._summaries.run(task, question.files, question.settings)
            return await self._document.answer(
                DocumentQuestion(
                    question.text,
                    question.files,
                    question.earlier_questions(),
                    question.extras,
                    question.context,
                ),
                question.settings,
                simpler=question.simpler,
            )
        return self._general.answer(
            question.history,
            question.settings,
            simpler=question.simpler,
            extras=question.extras,
            context=question.context,
        )

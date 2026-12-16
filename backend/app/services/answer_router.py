"""Chooses the answer mode for a chat (General or Document) and the answerer for it."""

from dataclasses import dataclass

from app.core.constants import (
    DOCUMENT_EARLIER_QUESTIONS,
    FILE_FAILED_MESSAGE,
    FILE_STILL_INDEXING_MESSAGE,
)
from app.core.errors import FileNotReady
from app.domain.enums import ChatMode, ClarityExtra, FileStatus, MessageRole
from app.domain.models import ChatTurn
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
    file_id: str | None  # set = Document mode
    needs_title: bool
    simpler: bool = False  # "Explain simpler"
    extras: tuple[ClarityExtra, ...] = ()  # "Make it clearer"

    def earlier_questions(self) -> tuple[str, ...]:
        """The user's questions before this one (newest last), for Document-mode follow-ups."""
        asked = [turn.content for turn in self.history[:-1] if turn.role == MessageRole.USER]
        return tuple(asked[-DOCUMENT_EARLIER_QUESTIONS:])

    @property
    def mode(self) -> ChatMode:
        """Document mode when the chat has a ready file, General otherwise."""
        return ChatMode.DOCUMENT if self.file_id else ChatMode.GENERAL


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

    def ready_file_id(self, file_id: str | None) -> str | None:
        """The file to answer from (None = General mode); FileNotReady if it can't be used."""
        info = self._files.info_or_none(file_id)
        if info is None:
            return None
        if info.status == FileStatus.READY:
            return info.id
        # Never fall back to General mode silently: the user expects answers from the file.
        failed = info.status == FileStatus.ERROR
        raise FileNotReady(FILE_FAILED_MESSAGE if failed else FILE_STILL_INDEXING_MESSAGE)

    async def answer(self, question: Question) -> Answer:
        """The answer stream from the right answerer."""
        if question.file_id:
            task = detect_task(question.text)
            if task:  # "Summarize", "Key points", "Extract tables": the whole file, not top-k
                return await self._summaries.run(task, question.file_id, question.settings)
            return await self._document.answer(
                DocumentQuestion(
                    question.text, question.file_id, question.earlier_questions(), question.extras
                ),
                question.settings,
                simpler=question.simpler,
            )
        return self._general.answer(
            question.history, question.settings, simpler=question.simpler, extras=question.extras
        )

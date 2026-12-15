"""Chooses the answer mode for a chat (General or Document) and the answerer for it."""

from dataclasses import dataclass

from app.core.constants import FILE_FAILED_MESSAGE, FILE_STILL_INDEXING_MESSAGE
from app.core.errors import FileNotReady
from app.domain.enums import ChatMode, FileStatus
from app.domain.models import ChatTurn
from app.schemas.settings import UserSettings
from app.services.answer import Answer
from app.services.document_answerer import DocumentAnswerer
from app.services.file_service import FileService
from app.services.general_answerer import GeneralAnswerer


@dataclass(frozen=True)
class Question:
    """Everything one answer needs, decided before streaming starts."""

    conversation_id: str
    text: str
    history: list[ChatTurn]
    settings: UserSettings
    file_id: str | None  # set = Document mode
    needs_title: bool

    @property
    def mode(self) -> ChatMode:
        """Document mode when the chat has a ready file, General otherwise."""
        return ChatMode.DOCUMENT if self.file_id else ChatMode.GENERAL


class AnswerRouter:
    """A chat with a ready file gets Document mode; a chat without one gets General mode."""

    def __init__(
        self, files: FileService, general: GeneralAnswerer, document: DocumentAnswerer
    ) -> None:
        self._files = files
        self._general = general
        self._document = document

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
            return await self._document.answer(question.text, question.file_id, question.settings)
        return self._general.answer(question.history, question.settings)

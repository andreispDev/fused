"""Small interfaces (Protocols) that services depend on. Providers and repos implement them."""

from collections.abc import AsyncIterator
from typing import Protocol

from app.domain.models import (
    ChatTurn,
    Chunk,
    Conversation,
    DetectedLanguage,
    FileRecord,
    Folder,
    GenerationOptions,
    GrammarResult,
    Message,
    Page,
    ScoredChunk,
)


class HealthProbe(Protocol):
    """Something whose availability we can check (e.g. Ollama)."""

    async def is_reachable(self) -> bool: ...


class LLM(Protocol):
    """Generates text from chat messages."""

    def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]: ...

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str: ...


class ModelLoader(Protocol):
    """Loads a model into memory ahead of time, so the first answer starts fast."""

    async def load(self, options: GenerationOptions) -> None: ...


class ModelCatalog(Protocol):
    """Lists the models installed locally."""

    async def list_models(self) -> list[str]: ...


class Embedder(Protocol):
    """Turns texts into vectors."""

    async def embed(self, texts: list[str], model: str) -> list[list[float]]: ...


class VectorStore(Protocol):
    """Stores chunk vectors per file and finds the closest ones."""

    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None: ...

    async def search(self, file_id: str, vector: list[float], top_k: int) -> list[ScoredChunk]: ...

    async def delete_file(self, file_id: str) -> None: ...

    async def chunks(self, file_id: str) -> list[Chunk]: ...


class FileParser(Protocol):
    """Turns one kind of file into pages of text."""

    extensions: tuple[str, ...]

    def parse(self, path: str) -> list[Page]: ...


class LanguageDetector(Protocol):
    """Guesses the language of a text."""

    def detect(self, text: str) -> DetectedLanguage: ...


class GrammarChecker(Protocol):
    """Sends a grammar prompt and returns the model's validated JSON reply."""

    async def check(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> GrammarResult: ...


class ConversationRepository(Protocol):
    """Stores conversations."""

    def list_recent(self) -> list[Conversation]: ...

    def get(self, conversation_id: str) -> Conversation | None: ...

    def save(self, conversation: Conversation) -> Conversation: ...

    def delete(self, conversation_id: str) -> bool: ...


class FolderRepository(Protocol):
    """Stores sidebar folders."""

    def list_all(self) -> list[Folder]: ...

    def get(self, folder_id: str) -> Folder | None: ...

    def save(self, folder: Folder) -> Folder: ...

    def delete(self, folder_id: str) -> bool: ...


class MessageRepository(Protocol):
    """Stores the messages of conversations."""

    def save(self, message: Message) -> Message: ...

    def list_for_conversation(self, conversation_id: str) -> list[Message]: ...

    def recent(self, conversation_id: str, limit: int) -> list[Message]: ...


class SettingsRepository(Protocol):
    """Stores user settings as key -> JSON text."""

    def get_all(self) -> dict[str, str]: ...

    def set_many(self, values: dict[str, str]) -> None: ...


class FileRepository(Protocol):
    """Stores uploaded-file records (the bytes live on disk, the vectors in the VectorStore)."""

    def get(self, file_id: str) -> FileRecord | None: ...

    def save(self, record: FileRecord) -> FileRecord: ...

    def delete(self, file_id: str) -> None: ...

    def list_unfinished(self) -> list[FileRecord]: ...

    def list_all(self) -> list[FileRecord]: ...

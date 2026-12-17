"""Small interfaces (Protocols) that services depend on. Providers and repos implement them."""

from collections.abc import AsyncIterator, Sequence
from datetime import datetime
from typing import Protocol

from app.domain.enums import UsageKind
from app.domain.models import (
    ChatTurn,
    Chunk,
    Conversation,
    DetectedLanguage,
    FileRecord,
    Folder,
    GenerationOptions,
    GrammarResult,
    MemoryFact,
    Message,
    Note,
    Page,
    Role,
    ScoredChunk,
    Task,
)
from app.domain.security import WrappedKey
from app.domain.stats import (
    AppCounts,
    GenerationStats,
    InstalledModel,
    LoadedModel,
    ModelUsage,
    SystemStats,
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

    async def search(
        self, file_ids: Sequence[str], vector: list[float], top_k: int
    ) -> list[ScoredChunk]: ...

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


class FactRepository(Protocol):
    """Stores what projects remember (the text sealed like chat text)."""

    def list_for_project(self, project_id: str) -> list[MemoryFact]: ...

    def get(self, fact_id: str) -> MemoryFact | None: ...

    def save(self, fact: MemoryFact) -> MemoryFact: ...

    def delete(self, fact_id: str) -> bool: ...


class FactIndex(Protocol):
    """Finds a project's facts closest to a question (vectors only; the text stays sealed)."""

    async def add(self, fact_id: str, project_id: str, vector: list[float]) -> None: ...

    async def search(
        self, project_id: str, vector: list[float], top_k: int
    ) -> list[tuple[str, float]]: ...

    async def delete(self, fact_ids: Sequence[str]) -> None: ...


class NoteRepository(Protocol):
    """Stores project notes (title and body sealed like chat text)."""

    def list_for_project(self, project_id: str) -> list[Note]: ...

    def get(self, note_id: str) -> Note | None: ...

    def save(self, note: Note) -> Note: ...

    def delete(self, note_id: str) -> bool: ...


class TaskRepository(Protocol):
    """Stores project tasks (the title sealed like chat text)."""

    def list_for_project(self, project_id: str) -> list[Task]: ...

    def list_open(self) -> list[Task]: ...

    def list_reminders_due(self, until: datetime) -> list[Task]: ...

    def get(self, task_id: str) -> Task | None: ...

    def save(self, task: Task) -> Task: ...

    def delete(self, task_id: str) -> bool: ...


class RoleRepository(Protocol):
    """Stores the roles the user made (the built-in ones live in code)."""

    def list_all(self) -> list[Role]: ...

    def get(self, role_id: str) -> Role | None: ...

    def save(self, role: Role) -> Role: ...

    def delete(self, role_id: str) -> bool: ...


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

    def list_newest_first(self, conversation_id: str | None) -> list[Message]: ...


class SettingsRepository(Protocol):
    """Stores user settings as key -> JSON text."""

    def get_all(self) -> dict[str, str]: ...

    def set_many(self, values: dict[str, str]) -> None: ...


class SecretStore(Protocol):
    """Small secrets (such as an API key), stored encrypted while the PIN lock is on."""

    def get(self, name: str) -> str | None: ...

    def put(self, name: str, value: str) -> None: ...

    def delete(self, name: str) -> None: ...


class FileRepository(Protocol):
    """Stores uploaded-file records (the bytes live on disk, the vectors in the VectorStore)."""

    def get(self, file_id: str) -> FileRecord | None: ...

    def save(self, record: FileRecord) -> FileRecord: ...

    def delete(self, file_id: str) -> None: ...

    def list_unfinished(self) -> list[FileRecord]: ...

    def list_all(self) -> list[FileRecord]: ...

    def list_for_conversation(self, conversation_id: str) -> list[FileRecord]: ...

    def list_for_project(self, project_id: str) -> list[FileRecord]: ...


class UsageRecorder(Protocol):
    """Keeps a note of each model call, for the dashboard."""

    def record(self, stats: GenerationStats) -> None: ...


class UsageReader(Protocol):
    """Adds up the recorded model calls."""

    def by_model(self) -> list[ModelUsage]: ...

    def count(self, kind: UsageKind) -> int: ...


class AppStatsReader(Protocol):
    """Counts what the app has stored."""

    def counts(self) -> AppCounts: ...

    def question_times(self, since: datetime) -> list[datetime]: ...


class SystemMonitor(Protocol):
    """Reads CPU, memory and disk use."""

    def snapshot(self) -> SystemStats: ...


class ModelRuntime(Protocol):
    """What Ollama has installed and loaded."""

    async def installed_models(self) -> list[InstalledModel]: ...

    async def loaded_models(self) -> list[LoadedModel]: ...


class Crypto(Protocol):
    """Makes and protects the data key, and encrypts text with it."""

    def new_key(self) -> bytes: ...

    def wrap_key(self, key: bytes, pin: str) -> WrappedKey: ...

    def unwrap_key(self, wrapped: WrappedKey, pin: str) -> bytes | None: ...

    def encrypt(self, key: bytes, text: str) -> str: ...

    def decrypt(self, key: bytes, token: str) -> str: ...


class LockStore(Protocol):
    """Keeps the wrapped data key; nothing stored means the lock is off."""

    def get(self) -> WrappedKey | None: ...

    def save(self, wrapped: WrappedKey) -> None: ...

    def clear(self) -> None: ...


class Cipher(Protocol):
    """Encrypts chat text on the way into the database and decrypts it on the way out."""

    def seal(self, text: str) -> str: ...

    def open(self, text: str) -> str: ...


class Resealable(Protocol):
    """Stored text that can be rewritten with the cipher's current state (on/off)."""

    def reseal_all(self) -> int: ...


class ProtectedData(Protocol):
    """All data the PIN lock protects: re-encrypt it (lock on/off) or wipe it (forgot PIN)."""

    def reseal(self) -> None: ...

    async def wipe(self) -> None: ...

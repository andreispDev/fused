"""Small interfaces (Protocols) that services depend on. Providers implement them."""

from collections.abc import AsyncIterator
from typing import Protocol

from app.domain.models import (
    ChatTurn,
    Chunk,
    DetectedLanguage,
    GrammarOptions,
    GrammarResult,
    Page,
    ScoredChunk,
)


class HealthProbe(Protocol):
    """Something whose availability we can check (e.g. Ollama)."""

    async def is_reachable(self) -> bool: ...


class LLM(Protocol):
    """Generates text from chat messages."""

    def stream(
        self, messages: list[ChatTurn], *, model: str, temperature: float
    ) -> AsyncIterator[str]: ...

    async def complete(
        self, messages: list[ChatTurn], *, model: str, temperature: float, json_mode: bool = False
    ) -> str: ...


class Embedder(Protocol):
    """Turns texts into vectors."""

    async def embed(self, texts: list[str]) -> list[list[float]]: ...


class VectorStore(Protocol):
    """Stores chunk vectors per file and finds the closest ones."""

    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None: ...

    async def search(self, file_id: str, vector: list[float], top_k: int) -> list[ScoredChunk]: ...

    async def delete_file(self, file_id: str) -> None: ...


class FileParser(Protocol):
    """Turns one kind of file into pages of text."""

    extensions: tuple[str, ...]

    def parse(self, path: str) -> list[Page]: ...


class LanguageDetector(Protocol):
    """Guesses the language of a text."""

    def detect(self, text: str) -> DetectedLanguage: ...


class GrammarChecker(Protocol):
    """Finds and fixes grammar mistakes in English text."""

    async def check(self, text: str, options: GrammarOptions) -> GrammarResult: ...

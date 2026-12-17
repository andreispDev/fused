"""Fake VectorStore: keeps chunks in a dict; search returns them with scripted scores."""

from collections.abc import Sequence

from app.domain.models import Chunk, ScoredChunk


class FakeVectorStore:
    """Implements the VectorStore protocol in memory."""

    def __init__(self, scores: list[float] | None = None) -> None:
        self.scores = scores or []
        self.chunks_by_file: dict[str, list[Chunk]] = {}
        self.vectors: dict[str, list[list[float]]] = {}

    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None:
        """Remember the chunks of a file."""
        self.chunks_by_file.setdefault(file_id, []).extend(chunks)
        self.vectors.setdefault(file_id, []).extend(vectors)

    async def search(
        self, file_ids: Sequence[str], vector: list[float], top_k: int
    ) -> list[ScoredChunk]:
        """The files' first chunks (in the order given), paired with the scripted scores."""
        stored = [c for file_id in file_ids for c in self.chunks_by_file.get(file_id, [])][:top_k]
        return [ScoredChunk(c, s) for c, s in zip(stored, self.scores, strict=False)]

    async def chunks(self, file_id: str) -> list[Chunk]:
        """Every chunk of the file, in the order added."""
        return list(self.chunks_by_file.get(file_id, []))

    async def delete_file(self, file_id: str) -> None:
        """Forget a file."""
        self.chunks_by_file.pop(file_id, None)
        self.vectors.pop(file_id, None)

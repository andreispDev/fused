"""Fake VectorStore: keeps chunks in a dict; search returns them with scripted scores."""

from app.domain.models import Chunk, ScoredChunk


class FakeVectorStore:
    """Implements the VectorStore protocol in memory."""

    def __init__(self, scores: list[float] | None = None) -> None:
        self.scores = scores or []
        self.chunks: dict[str, list[Chunk]] = {}
        self.vectors: dict[str, list[list[float]]] = {}

    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None:
        """Remember the chunks of a file."""
        self.chunks.setdefault(file_id, []).extend(chunks)
        self.vectors.setdefault(file_id, []).extend(vectors)

    async def search(self, file_id: str, vector: list[float], top_k: int) -> list[ScoredChunk]:
        """The file's first chunks, paired with the scripted scores."""
        stored = self.chunks.get(file_id, [])[:top_k]
        return [ScoredChunk(c, s) for c, s in zip(stored, self.scores, strict=False)]

    async def delete_file(self, file_id: str) -> None:
        """Forget a file."""
        self.chunks.pop(file_id, None)
        self.vectors.pop(file_id, None)

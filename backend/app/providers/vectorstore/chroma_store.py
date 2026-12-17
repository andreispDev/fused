"""VectorStore backed by an embedded, persistent ChromaDB (one collection, filtered by file)."""

import asyncio
from collections.abc import Sequence
from pathlib import Path
from typing import Any, cast

import chromadb
from chromadb.api.types import Where
from chromadb.config import Settings

from app.core.constants import CHROMA_COLLECTION
from app.domain.models import Chunk, ScoredChunk

# Chroma limits how many items one call may add.
_ADD_BATCH = 1000


def _metadata(chunk: Chunk) -> dict[str, str | int]:
    return {"file_id": chunk.file_id, "page": chunk.page, "chunk_index": chunk.chunk_index}


def _scored(text: str, meta: Any, distance: float) -> ScoredChunk:
    chunk = Chunk(str(meta["file_id"]), int(meta["page"]), int(meta["chunk_index"]), text)
    return ScoredChunk(chunk=chunk, score=1.0 - distance)  # cosine distance -> similarity


class ChromaVectorStore:
    """Implements VectorStore. Chroma is synchronous, so calls run in a worker thread."""

    def __init__(self, path: Path) -> None:
        # Telemetry off (CLAUDE.md hard rule 7). No embedding function: vectors come from Ollama,
        # and Chroma's default would download a model from the internet.
        client = chromadb.PersistentClient(
            path=str(path), settings=Settings(anonymized_telemetry=False)
        )
        self._collection = client.get_or_create_collection(
            CHROMA_COLLECTION, embedding_function=None, configuration={"hnsw": {"space": "cosine"}}
        )

    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None:
        """Store the chunks of one file with their vectors."""
        await asyncio.to_thread(self._add, file_id, chunks, vectors)

    async def search(
        self, file_ids: Sequence[str], vector: list[float], top_k: int
    ) -> list[ScoredChunk]:
        """The top_k chunks of these files closest to the vector, best first (one query)."""
        if not file_ids:
            return []
        return await asyncio.to_thread(self._search, list(file_ids), vector, top_k)

    async def delete_file(self, file_id: str) -> None:
        """Remove every chunk of a file."""
        await asyncio.to_thread(self._collection.delete, where={"file_id": file_id})

    async def chunks(self, file_id: str) -> list[Chunk]:
        """Every chunk of a file, in reading order (for whole-document summaries)."""
        return await asyncio.to_thread(self._chunks, file_id)

    def _chunks(self, file_id: str) -> list[Chunk]:
        result = self._collection.get(
            where={"file_id": file_id}, include=["documents", "metadatas"]
        )
        texts = result["documents"] or []
        metas = result["metadatas"] or []
        chunks = [_scored(t, m, 1.0).chunk for t, m in zip(texts, metas, strict=True)]
        return sorted(chunks, key=lambda chunk: chunk.chunk_index)

    def _add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None:
        for start in range(0, len(chunks), _ADD_BATCH):
            batch = chunks[start : start + _ADD_BATCH]
            self._collection.add(
                ids=[f"{file_id}:{chunk.chunk_index}" for chunk in batch],
                embeddings=vectors[start : start + _ADD_BATCH],  # type: ignore[arg-type]
                documents=[chunk.text for chunk in batch],
                metadatas=[_metadata(chunk) for chunk in batch],
            )

    def _search(self, file_ids: list[str], vector: list[float], top_k: int) -> list[ScoredChunk]:
        # Chroma's Where type is a union mypy can't match a literal against, hence the cast.
        where = cast(Where, {"file_id": {"$in": file_ids}})
        result = self._collection.query(
            query_embeddings=vector,
            n_results=top_k,
            where=where,
            include=["documents", "metadatas", "distances"],
        )
        texts = (result["documents"] or [[]])[0]
        metas = (result["metadatas"] or [[]])[0]
        distances = (result["distances"] or [[]])[0]
        return [_scored(t, m, d) for t, m, d in zip(texts, metas, distances, strict=True)]

"""FactIndex backed by its own ChromaDB collection: vectors and project ids, never fact text."""

import asyncio
from collections.abc import Sequence
from pathlib import Path
from typing import cast

import chromadb
from chromadb.api.types import Where
from chromadb.config import Settings

from app.core.constants import CHROMA_FACTS_COLLECTION


class ChromaFactIndex:
    """Implements FactIndex. Chroma is synchronous, so calls run in a worker thread."""

    def __init__(self, path: Path) -> None:
        # Telemetry off and no embedding function, like ChromaVectorStore.
        client = chromadb.PersistentClient(
            path=str(path), settings=Settings(anonymized_telemetry=False)
        )
        self._collection = client.get_or_create_collection(
            CHROMA_FACTS_COLLECTION,
            embedding_function=None,
            configuration={"hnsw": {"space": "cosine"}},
        )

    async def add(self, fact_id: str, project_id: str, vector: list[float]) -> None:
        """Store (or replace) a fact's vector."""
        await asyncio.to_thread(
            self._collection.upsert,
            ids=[fact_id],
            embeddings=[vector],  # type: ignore[arg-type]
            metadatas=[{"project_id": project_id}],
        )

    async def search(
        self, project_id: str, vector: list[float], top_k: int
    ) -> list[tuple[str, float]]:
        """(fact id, similarity 0..1) of the project's closest facts, best first."""
        return await asyncio.to_thread(self._search, project_id, vector, top_k)

    async def delete(self, fact_ids: Sequence[str]) -> None:
        """Forget these facts' vectors."""
        if fact_ids:
            await asyncio.to_thread(self._collection.delete, ids=list(fact_ids))

    def _search(self, project_id: str, vector: list[float], top_k: int) -> list[tuple[str, float]]:
        where = cast(Where, {"project_id": project_id})
        found = self._collection.query(
            query_embeddings=vector, n_results=top_k, where=where, include=["distances"]
        )
        ids = found["ids"][0] if found["ids"] else []
        distances = (found["distances"] or [[]])[0]
        return [(fact_id, 1.0 - d) for fact_id, d in zip(ids, distances, strict=True)]

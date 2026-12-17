"""ChromaVectorStore against a real embedded Chroma in a temp folder."""

from pathlib import Path

import pytest

from app.domain.models import Chunk
from app.providers.vectorstore.chroma_store import ChromaVectorStore


def chunk(file_id: str, index: int, text: str) -> Chunk:
    return Chunk(file_id=file_id, page=index + 1, chunk_index=index, text=text)


@pytest.fixture
def store(tmp_path: Path) -> ChromaVectorStore:
    return ChromaVectorStore(tmp_path / "chroma")


async def test_search_returns_closest_chunks_of_that_file_only(store: ChromaVectorStore) -> None:
    await store.add("f1", [chunk("f1", 0, "cats"), chunk("f1", 1, "dogs")], [[1, 0], [0, 1]])
    await store.add("f2", [chunk("f2", 0, "other cats")], [[1, 0]])

    results = await store.search(["f1"], [0.9, 0.1], top_k=5)

    assert [r.chunk.text for r in results] == ["cats", "dogs"]
    assert results[0].chunk == chunk("f1", 0, "cats")
    assert results[0].score > 0.95 > results[1].score  # similarity = 1 - cosine distance


async def test_delete_file_removes_only_its_chunks(store: ChromaVectorStore) -> None:
    await store.add("f1", [chunk("f1", 0, "cats")], [[1, 0]])
    await store.add("f2", [chunk("f2", 0, "dogs")], [[1, 0]])

    await store.delete_file("f1")

    assert await store.search(["f1"], [1, 0], top_k=5) == []
    assert len(await store.search(["f2"], [1, 0], top_k=5)) == 1


async def test_data_survives_reopening(tmp_path: Path) -> None:
    await ChromaVectorStore(tmp_path / "chroma").add("f1", [chunk("f1", 0, "kept")], [[1, 0]])

    results = await ChromaVectorStore(tmp_path / "chroma").search(["f1"], [1, 0], top_k=1)

    assert [r.chunk.text for r in results] == ["kept"]

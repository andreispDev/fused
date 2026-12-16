"""IngestionService edge cases: interrupted runs and files removed mid-way."""

from collections.abc import AsyncIterator
from pathlib import Path

from app.core.constants import INTERRUPTED_INDEXING_MESSAGE
from app.domain.enums import FileStatus
from app.domain.models import Chunk
from tests.conftest import make_test_container
from tests.fakes.fake_vector_store import FakeVectorStore


async def pieces(data: bytes) -> AsyncIterator[bytes]:
    yield data


async def test_files_left_unfinished_are_marked_as_failed_at_startup(tmp_path: Path) -> None:
    container = make_test_container(tmp_path)
    chat = container.conversations.create()
    stuck = await container.files.upload(chat.id, "a.txt", "text/plain", pieces(b"Text."))

    container.ingestion.fail_interrupted()  # e.g. the app was closed before indexing ran

    info = container.files.info(stuck.id)
    assert (info.status, info.error_msg) == (FileStatus.ERROR, INTERRUPTED_INDEXING_MESSAGE)


async def test_ready_files_are_left_alone_at_startup(tmp_path: Path) -> None:
    container = make_test_container(tmp_path)
    chat = container.conversations.create()
    info = await container.files.upload(chat.id, "a.txt", "text/plain", pieces(b"Text."))
    await container.ingestion.ingest(info.id)

    container.ingestion.fail_interrupted()

    assert container.files.info(info.id).status == FileStatus.READY


async def test_a_file_removed_while_indexing_is_not_brought_back(tmp_path: Path) -> None:
    store = FakeVectorStore()
    container = make_test_container(tmp_path, store=store)
    chat = container.conversations.create()
    info = await container.files.upload(chat.id, "a.txt", "text/plain", pieces(b"Some text."))
    original_add = store.add

    async def add_then_remove(
        file_id: str, chunks: list[Chunk], vectors: list[list[float]]
    ) -> None:
        await original_add(file_id, chunks, vectors)
        await container.files.discard(file_id)  # the user removes it during indexing

    store.add = add_then_remove  # type: ignore[method-assign]
    await container.ingestion.ingest(info.id)

    assert container.files.info_or_none(info.id) is None
    assert store.chunks_by_file == {}

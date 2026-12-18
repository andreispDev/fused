"""Index an uploaded file: parse → chunk → embed → store, updating its status as it goes."""

import logging
from dataclasses import replace

from app.core.constants import INTERRUPTED_INDEXING_MESSAGE
from app.core.errors import AppError, FileNotFound
from app.domain.enums import FileStatus
from app.domain.interfaces import Embedder, FileRepository, VectorStore
from app.domain.models import Chunk, FileRecord
from app.services.file_reader import UploadedFileReader
from app.services.job_queue import JobQueue
from app.services.settings_service import SettingsService
from app.services.text_chunker import chunk_pages

logger = logging.getLogger(__name__)


class IngestionService:
    """Runs in the background after an upload. Failures end in status `error` with a message.

    Files are read one at a time, in the order they arrived: reading many at once would fill
    the computer's memory and slow down chat. A file waiting its turn stays `uploaded`.
    """

    def __init__(  # noqa: PLR0913  (repositories, reader, model, index, settings, turns)
        self,
        files: FileRepository,
        reader: UploadedFileReader,
        embedder: Embedder,
        store: VectorStore,
        settings: SettingsService,
        queue: JobQueue | None = None,
    ) -> None:
        self._files = files
        self._reader = reader
        self._embedder = embedder
        self._store = store
        self._settings = settings
        self._queue = queue or JobQueue()  # shared with scans

    async def ingest(self, file_id: str) -> None:
        """Index one uploaded file, after the ones before it. Skips removed or indexed files."""
        async with self._queue.turn():
            await self._ingest(file_id)

    async def _ingest(self, file_id: str) -> None:
        record = self._files.get(file_id)
        if record is None or record.status != FileStatus.UPLOADED:
            return
        try:
            pages = await self._reader.pages(self._save(replace(record, status=FileStatus.PARSING)))
            indexing = replace(record, status=FileStatus.INDEXING, page_count=pages[-1].number)
            record = self._save(indexing)
            settings = self._settings.get()
            chunks = chunk_pages(record.id, pages, settings.document.chunk_size)
            await self._store_chunks(record.id, chunks, settings.model.embedding_model)
        except AppError as exc:
            self.mark_failed(file_id, exc.message)
            return
        await self._finish(record, len(chunks))

    def mark_failed(self, file_id: str, message: str) -> None:
        """Put a file in status `error`, if it still exists."""
        record = self._files.get(file_id)
        if record is not None:
            self._files.save(replace(record, status=FileStatus.ERROR, error_msg=message))

    def fail_interrupted(self) -> None:
        """At startup: files left half-indexed by a closed app can't finish; say so."""
        for record in self._files.list_unfinished():
            self.mark_failed(record.id, INTERRUPTED_INDEXING_MESSAGE)

    async def _store_chunks(self, file_id: str, chunks: list[Chunk], model: str) -> None:
        vectors = await self._embedder.embed([chunk.text for chunk in chunks], model)
        await self._store.add(file_id, chunks, vectors)

    async def _finish(self, record: FileRecord, chunk_count: int) -> None:
        try:
            self._save(replace(record, status=FileStatus.READY, chunk_count=chunk_count))
        except FileNotFound:
            await self._store.delete_file(record.id)  # removed while indexing: drop its vectors
            return
        logger.info("Indexed %s: %d chunks", record.original_name, chunk_count)

    def _save(self, record: FileRecord) -> FileRecord:
        """Update the status; FileNotFound if the user removed the file meanwhile."""
        if self._files.get(record.id) is None:
            raise FileNotFound(record.id)  # never bring a removed file back
        return self._files.save(record)

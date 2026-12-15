"""Reads an uploaded file from disk into pages, with the right parser."""

import asyncio
from pathlib import Path

from app.core.constants import NO_TEXT_MESSAGE, NO_TEXT_PDF_MESSAGE
from app.core.errors import FileUnreadable
from app.domain.models import FileRecord, Page
from app.parsers.registry import ParserRegistry
from app.services.file_service import upload_path


def no_text_message(record: FileRecord) -> str:
    """A PDF without text is almost always a scan, so say so."""
    return NO_TEXT_PDF_MESSAGE if record.extension == ".pdf" else NO_TEXT_MESSAGE


class UploadedFileReader:
    """Pages of an upload; FileUnreadable if it has no text at all."""

    def __init__(self, parsers: ParserRegistry, uploads_dir: Path) -> None:
        self._parsers = parsers
        self._uploads_dir = uploads_dir

    async def pages(self, record: FileRecord) -> list[Page]:
        """Parse in a worker thread: parsing is CPU-bound and must not block the server."""
        parser = self._parsers.for_file(f"{record.id}{record.extension}")
        path = str(upload_path(self._uploads_dir, record))
        pages = await asyncio.to_thread(parser.parse, path)
        if not pages:
            raise FileUnreadable(no_text_message(record))
        return pages

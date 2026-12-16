"""Reads an uploaded file from disk into pages, with the right parser (or the vision model)."""

import asyncio
from pathlib import Path

from app.core.constants import (
    IMAGE_MIMES,
    NO_TEXT_IN_IMAGE_MESSAGE,
    NO_TEXT_MESSAGE,
    NO_TEXT_PDF_MESSAGE,
    VISION_MAX_PAGES,
)
from app.core.errors import FileUnreadable
from app.domain.models import FileRecord, Page
from app.parsers.page_imager import PageImager
from app.parsers.registry import ParserRegistry
from app.services.file_service import upload_path
from app.services.picture_reader import PictureReader

_PDF = ".pdf"


def no_text_message(record: FileRecord) -> str:
    """Why a file gave no text: a picture, a PDF (even read as pictures), anything else."""
    if record.extension in IMAGE_MIMES:
        return NO_TEXT_IN_IMAGE_MESSAGE
    return NO_TEXT_PDF_MESSAGE if record.extension == _PDF else NO_TEXT_MESSAGE


class UploadedFileReader:
    """Pages of an upload; FileUnreadable if it has no text at all.

    Pictures go to the vision model. So does a PDF with no text layer: it is a scan.
    """

    def __init__(
        self,
        parsers: ParserRegistry,
        uploads_dir: Path,
        imager: PageImager,
        pictures: PictureReader,
    ) -> None:
        self._parsers = parsers
        self._uploads_dir = uploads_dir
        self._imager = imager
        self._pictures = pictures

    async def pages(self, record: FileRecord) -> list[Page]:
        """Parse in a worker thread: parsing is CPU-bound and must not block the server."""
        path = str(upload_path(self._uploads_dir, record))
        if record.extension in IMAGE_MIMES:
            pages = await self._pictures.pages([await asyncio.to_thread(self._imager.image, path)])
        else:
            pages = await self._read_text(record, path)
        if not pages:
            raise FileUnreadable(no_text_message(record))
        return pages

    async def _read_text(self, record: FileRecord, path: str) -> list[Page]:
        parser = self._parsers.for_file(f"{record.id}{record.extension}")
        pages = await asyncio.to_thread(parser.parse, path)
        if pages or record.extension != _PDF:
            return pages
        scans = await asyncio.to_thread(self._imager.pdf_pages, path, VISION_MAX_PAGES)
        return await self._pictures.pages(scans)

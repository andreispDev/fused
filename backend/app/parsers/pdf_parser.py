"""PDF → one Page per PDF page (PyMuPDF)."""

import pymupdf

from app.core.constants import UNREADABLE_FILE_MESSAGE
from app.core.errors import FileUnreadable
from app.domain.models import Page
from app.parsers.base import non_empty_pages


class PdfParser:
    """Reads the selectable text of every page. Scanned pages have none (no OCR in v1)."""

    extensions: tuple[str, ...] = (".pdf",)

    def parse(self, path: str) -> list[Page]:
        """Pages with text; page numbers match the PDF."""
        try:
            with pymupdf.open(path) as document:  # type: ignore[no-untyped-call]  # untyped lib
                if document.needs_pass:
                    raise FileUnreadable(UNREADABLE_FILE_MESSAGE)
                return non_empty_pages([page.get_text() for page in document])
        except (pymupdf.FileDataError, pymupdf.EmptyFileError, RuntimeError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc

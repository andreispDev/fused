"""Pictures for the vision model: an image file, or the pages of a scanned PDF, as PNG."""

import pymupdf

from app.core.constants import SCAN_RENDER_DPI, UNREADABLE_FILE_MESSAGE, VISION_MAX_SIDE_PX
from app.core.errors import FileUnreadable

_POINTS_PER_INCH = 72


def _fit(width: float, height: float, zoom: float) -> float:
    """The zoom, made smaller if needed so the longer side is at most VISION_MAX_SIDE_PX."""
    return min(zoom, VISION_MAX_SIDE_PX / max(width, height, 1))


class PageImager:
    """Renders with PyMuPDF, which reads PNG, JPEG, GIF, BMP and PDF alike (not WebP)."""

    def image(self, path: str) -> bytes:
        """The picture as one PNG, scaled down if it is very large."""
        return self._render(path, max_pages=1, zoom=1.0)[0]

    def pdf_pages(self, path: str, max_pages: int) -> list[bytes]:
        """The first `max_pages` pages of a PDF, as PNGs."""
        return self._render(path, max_pages, zoom=SCAN_RENDER_DPI / _POINTS_PER_INCH)

    def _render(self, path: str, max_pages: int, zoom: float) -> list[bytes]:
        try:
            with pymupdf.open(path) as document:  # type: ignore[no-untyped-call]  # untyped lib
                pages = [document[index] for index in range(min(max_pages, len(document)))]
                return [self._png(page, zoom) for page in pages]
        except (pymupdf.FileDataError, pymupdf.EmptyFileError, RuntimeError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc

    @staticmethod
    def _png(page: pymupdf.Page, zoom: float) -> bytes:
        scale = _fit(page.rect.width, page.rect.height, zoom)
        matrix = pymupdf.Matrix(scale, scale)  # type: ignore[no-untyped-call]
        pixmap = page.get_pixmap(matrix=matrix, alpha=False)
        return bytes(pixmap.tobytes("png"))  # type: ignore[no-untyped-call]

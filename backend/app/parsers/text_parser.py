"""TXT, Markdown, code and config files → a single Page."""

from pathlib import Path

from app.core.constants import CODE_EXTENSIONS
from app.domain.models import Page
from app.parsers.base import non_empty_pages


class TextParser:
    """Plain text has no pages, so the whole file is page 1."""

    extensions: tuple[str, ...] = (".txt", ".md", *CODE_EXTENSIONS)

    def parse(self, path: str) -> list[Page]:
        """The file's text (UTF-8, with a BOM if present; undecodable bytes are replaced)."""
        text = Path(path).read_text(encoding="utf-8-sig", errors="replace")
        return non_empty_pages([text])

"""Finds the parser for a file. Open/Closed: a new file type is a new parser in the list."""

from pathlib import Path

from app.core.errors import UnsupportedFileType
from app.domain.interfaces import FileParser


class ParserRegistry:
    """Maps file extensions to parsers."""

    def __init__(self, parsers: list[FileParser]) -> None:
        self._by_ext = {ext: parser for parser in parsers for ext in parser.extensions}

    @property
    def extensions(self) -> list[str]:
        """Every extension some parser can read, e.g. ['.csv', '.docx', ...]."""
        return sorted(self._by_ext)

    def for_file(self, filename: str) -> FileParser:
        """The parser for this file name, or UnsupportedFileType."""
        parser = self._by_ext.get(Path(filename).suffix.lower())
        if parser is None:
            raise UnsupportedFileType(filename, self.extensions)
        return parser

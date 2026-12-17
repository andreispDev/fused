"""Word and Excel files from a letter, a chat answer or a table (no model call)."""

import re

from app.core.constants import MAX_EXPORT_CELLS
from app.core.errors import InvalidRequest
from app.domain.documents import Block, DocumentWriter, Run
from app.schemas.documents import ExcelExportIn, WordExportIn

UNSAFE = re.compile(r"[^\w .()-]+")
SPACES = re.compile(r"\s+")


def file_name(title: str, extension: str, fallback: str = "Document") -> str:
    """A name Windows accepts: unsafe characters dropped, never blank."""
    stem = SPACES.sub(" ", UNSAFE.sub("", title)).strip(" .") or fallback
    return f"{stem[:80]}{extension}"


class ExportService:
    """Turns what the screen shows into Office files."""

    def __init__(self, writer: DocumentWriter) -> None:
        self._writer = writer

    def word(self, body: WordExportIn) -> tuple[str, bytes]:
        """(file name, .docx)"""
        blocks = [
            Block(
                kind=block.kind,
                runs=tuple(Run(r.text, r.bold, r.italic, r.underline) for r in block.runs),
                level=block.level,
                rows=tuple(tuple(row) for row in block.rows),
            )
            for block in body.blocks
        ]
        self._check_size(sum(len(row) for block in body.blocks for row in block.rows))
        return file_name(body.title, ".docx"), self._writer.word(blocks)

    def excel(self, body: ExcelExportIn) -> tuple[str, bytes]:
        """(file name, .xlsx)"""
        self._check_size(sum(len(row) for table in body.tables for row in table))
        return file_name(body.title, ".xlsx", "Tables"), self._writer.excel(body.tables)

    @staticmethod
    def _check_size(cells: int) -> None:
        if cells > MAX_EXPORT_CELLS:
            raise InvalidRequest(f"Too many table cells to export (more than {MAX_EXPORT_CELLS}).")

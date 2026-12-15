"""DOCX → one Page per Word section (Word files have no fixed pages)."""

import zipfile

import docx
from docx.document import Document
from docx.opc.exceptions import PackageNotFoundError
from docx.table import Table
from docx.text.paragraph import Paragraph

from app.core.constants import UNREADABLE_FILE_MESSAGE
from app.core.errors import FileUnreadable
from app.domain.models import Page
from app.parsers.base import non_empty_pages


def _table_text(table: Table) -> str:
    return "\n".join(" | ".join(cell.text.strip() for cell in row.cells) for row in table.rows)


def _ends_section(paragraph: Paragraph) -> bool:
    """Word stores a section break in the last paragraph of the section."""
    properties = paragraph._p.pPr  # noqa: SLF001 (python-docx has no public API for this)
    return properties is not None and properties.sectPr is not None


def _section_texts(document: Document) -> list[str]:
    sections: list[list[str]] = [[]]
    for block in document.iter_inner_content():
        if isinstance(block, Table):
            sections[-1].append(_table_text(block))
            continue
        sections[-1].append(block.text)
        if _ends_section(block):
            sections.append([])
    return ["\n".join(lines) for lines in sections]


class DocxParser:
    """Reads paragraphs and tables in order; page number = section number."""

    extensions: tuple[str, ...] = (".docx",)

    def parse(self, path: str) -> list[Page]:
        """Sections with text."""
        try:
            document = docx.Document(path)
        except (PackageNotFoundError, zipfile.BadZipFile, KeyError, ValueError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc
        return non_empty_pages(_section_texts(document))

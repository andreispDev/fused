"""Word (python-docx) and Excel (openpyxl) files from a document's blocks and tables."""

import io
import re
from collections.abc import Sequence

from docx import Document
from docx.document import Document as DocxDocument
from docx.shared import Pt
from docx.text.paragraph import Paragraph
from openpyxl import Workbook
from openpyxl.styles import Font

from app.domain.documents import Block, BlockKind, Run, Table

STYLES = {
    BlockKind.PARAGRAPH: None,
    BlockKind.BULLET: "List Bullet",
    BlockKind.NUMBER: "List Number",
    BlockKind.QUOTE: "Quote",
    BlockKind.CODE: None,
}
NUMBER = re.compile(r"-?\d+(?:\.\d+)?")
MAX_HEADING_LEVEL = 4
MAX_COLUMN_WIDTH = 60


def _add_runs(paragraph: Paragraph, runs: Sequence[Run], code: bool = False) -> None:
    for piece in runs:
        run = paragraph.add_run(piece.text)
        run.bold, run.italic, run.underline = piece.bold, piece.italic, piece.underline
        if code:
            run.font.name, run.font.size = "Consolas", Pt(10)


def _add_table(document: DocxDocument, rows: Sequence[Sequence[str]]) -> None:
    width = max((len(row) for row in rows), default=0)
    if width == 0:
        return
    table = document.add_table(rows=len(rows), cols=width)
    table.style = "Table Grid"
    for r, row in enumerate(rows):
        for c, text in enumerate(row):
            cell = table.cell(r, c)
            cell.text = text
            if r == 0:
                for run in cell.paragraphs[0].runs:
                    run.bold = True


def _cell_value(text: str) -> str | int | float:
    """Numbers become numbers, so Excel can add them up."""
    plain = text.replace(",", "").strip()
    if not NUMBER.fullmatch(plain):
        return text
    return float(plain) if "." in plain else int(plain)


class OfficeWriter:
    """Implements DocumentWriter."""

    def word(self, blocks: Sequence[Block]) -> bytes:
        """A .docx with the blocks' headings, paragraphs, lists, quotes, code and tables."""
        document = Document()
        for block in blocks:
            if block.kind is BlockKind.TABLE:
                _add_table(document, block.rows)
            elif block.kind is BlockKind.HEADING:
                level = min(max(block.level, 1), MAX_HEADING_LEVEL)
                _add_runs(document.add_heading(level=level), block.runs)
            else:
                paragraph = document.add_paragraph(style=STYLES[block.kind])
                _add_runs(paragraph, block.runs, code=block.kind is BlockKind.CODE)
        out = io.BytesIO()
        document.save(out)
        return out.getvalue()

    def excel(self, tables: Sequence[Table]) -> bytes:
        """A .xlsx with one sheet per table; the first row is bold."""
        book = Workbook()
        for empty in list(book.worksheets):
            book.remove(empty)
        for number, rows in enumerate(tables, start=1):
            sheet = book.create_sheet(f"Table {number}")
            for row in rows:
                sheet.append([_cell_value(text) for text in row])
            for cell in sheet[1] if rows else ():
                cell.font = Font(bold=True)
            for column in sheet.columns:
                longest = max(len(str(cell.value or "")) for cell in column)
                sheet.column_dimensions[column[0].column_letter].width = min(
                    longest + 2, MAX_COLUMN_WIDTH
                )
        if not book.sheetnames:
            book.create_sheet("Table 1")
        out = io.BytesIO()
        book.save(out)
        return out.getvalue()

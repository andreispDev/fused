"""Word and Excel files open and keep headings, lists, styles, tables and numbers."""

import io

from docx import Document
from openpyxl import load_workbook

from app.domain.documents import Block, BlockKind, Run
from app.providers.documents.office_writer import OfficeWriter

writer = OfficeWriter()


def test_word_keeps_headings_lists_styles_and_tables() -> None:
    blocks = [
        Block(BlockKind.HEADING, (Run("Leave request"),), level=1),
        Block(BlockKind.PARAGRAPH, (Run("I ask for "), Run("three days", bold=True))),
        Block(BlockKind.BULLET, (Run("Monday"),)),
        Block(BlockKind.TABLE, rows=(("Day", "Hours"), ("Mon", "8"))),
    ]

    document = Document(io.BytesIO(writer.word(blocks)))

    heading, paragraph, bullet = document.paragraphs
    assert heading.style is not None and heading.style.name == "Heading 1"
    assert [(r.text, r.bold) for r in paragraph.runs] == [
        ("I ask for ", False),
        ("three days", True),
    ]
    assert bullet.style is not None and bullet.style.name == "List Bullet"
    assert document.tables[0].cell(1, 1).text == "8"


def test_excel_has_one_sheet_per_table_and_real_numbers() -> None:
    tables = [[["Item", "Cost"], ["Rice", "1,250.50"]], [["Name"], ["Ana"]]]

    book = load_workbook(io.BytesIO(writer.excel(tables)))

    assert book.sheetnames == ["Table 1", "Table 2"]
    first = book["Table 1"]
    assert first["B2"].value == 1250.5
    assert first["A1"].font.bold is True

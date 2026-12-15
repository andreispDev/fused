"""Each parser against a small real file made in a temp folder."""

from pathlib import Path

import docx
import pandas as pd
import pymupdf
import pytest
from docx.enum.section import WD_SECTION

from app.core.errors import FileUnreadable, UnsupportedFileType
from app.parsers.docx_parser import DocxParser
from app.parsers.pdf_parser import PdfParser
from app.parsers.registry import ParserRegistry
from app.parsers.table_parser import TableParser
from app.parsers.text_parser import TextParser


def make_pdf(path: Path, page_texts: list[str]) -> str:
    """A PDF whose pages hold these texts; an empty string makes a page with no text."""
    with pymupdf.open() as document:  # type: ignore[no-untyped-call]
        for text in page_texts:
            page = document.new_page()
            if text:
                page.insert_text((72, 72), text)
        document.save(path)
    return str(path)


def test_pdf_keeps_page_numbers_and_skips_empty_pages(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "a.pdf", ["Cells make energy.", "", "Leaves are green."])

    pages = PdfParser().parse(path)

    assert [(p.number, p.text) for p in pages] == [
        (1, "Cells make energy."),
        (3, "Leaves are green."),
    ]


def test_pdf_without_any_text_gives_no_pages(tmp_path: Path) -> None:
    assert PdfParser().parse(make_pdf(tmp_path / "scan.pdf", ["", ""])) == []


def test_damaged_pdf_is_unreadable(tmp_path: Path) -> None:
    path = tmp_path / "broken.pdf"
    path.write_bytes(b"%PDF-1.7 this is not really a pdf")

    with pytest.raises(FileUnreadable):
        PdfParser().parse(str(path))


def test_docx_sections_become_pages_and_tables_are_read(tmp_path: Path) -> None:
    document = docx.Document()
    document.add_paragraph("Chapter one text.")
    document.add_section(WD_SECTION.NEW_PAGE)
    document.add_paragraph("Chapter two text.")
    table = document.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text, table.rows[0].cells[1].text = "Price", "10"
    document.save(str(tmp_path / "a.docx"))

    pages = DocxParser().parse(str(tmp_path / "a.docx"))

    assert [(p.number, p.text) for p in pages] == [
        (1, "Chapter one text."),
        (2, "Chapter two text.\nPrice | 10"),
    ]


def test_text_file_is_one_page_and_tidied(tmp_path: Path) -> None:
    path = tmp_path / "notes.md"
    path.write_text("﻿# Title\n\n\n\nSome   text.  \n", encoding="utf-8")

    assert [(p.number, p.text) for p in TextParser().parse(str(path))] == [
        (1, "# Title\n\nSome text.")
    ]


def test_csv_rows_are_markdown_tables_in_batches_of_50(tmp_path: Path) -> None:
    path = tmp_path / "people.csv"
    rows = "\n".join(f"Person {i},{i}" for i in range(120))
    path.write_text(f"name,age\n{rows}\n", encoding="utf-8")

    pages = TableParser().parse(str(path))

    assert [p.number for p in pages] == [1, 2, 3]
    assert pages[0].text.splitlines()[:3] == ["| name | age |", "| --- | --- |", "| Person 0 | 0 |"]
    assert pages[2].text.startswith("| name | age |")  # every batch repeats the header
    assert pages[2].text.count("\n") == 21  # header + divider + 20 rows


def test_xlsx_sheets_are_named(tmp_path: Path) -> None:
    path = tmp_path / "book.xlsx"
    with pd.ExcelWriter(path) as writer:
        pd.DataFrame({"city": ["Manila"]}).to_excel(writer, sheet_name="Places", index=False)
        pd.DataFrame({"food": ["Adobo"]}).to_excel(writer, sheet_name="Food", index=False)

    texts = [p.text for p in TableParser().parse(str(path))]

    assert texts == [
        "Sheet: Places\n\n| city |\n| --- |\n| Manila |",
        "Sheet: Food\n\n| food |\n| --- |\n| Adobo |",
    ]


def test_registry_picks_by_extension_ignoring_case() -> None:
    registry = ParserRegistry([PdfParser(), TextParser()])

    assert isinstance(registry.for_file("Report.PDF"), PdfParser)
    assert registry.extensions == [".md", ".pdf", ".txt"]


def test_registry_rejects_unknown_types() -> None:
    with pytest.raises(UnsupportedFileType, match=r"\.pdf"):
        ParserRegistry([PdfParser()]).for_file("virus.exe")

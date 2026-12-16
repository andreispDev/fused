"""Each parser against a small real file made in a temp folder."""

from pathlib import Path

import docx
import pandas as pd
import pymupdf
import pytest
from docx.enum.section import WD_SECTION
from PIL import Image
from pptx import Presentation
from pptx.util import Inches

from app.core.constants import VISION_MAX_SIDE_PX
from app.core.errors import FileUnreadable, UnsupportedFileType
from app.parsers.docx_parser import DocxParser
from app.parsers.page_imager import PageImager
from app.parsers.pdf_parser import PdfParser
from app.parsers.pptx_parser import PptxParser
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
    assert {".md", ".pdf", ".txt", ".py", ".json", ".html"} <= set(registry.extensions)


def test_registry_rejects_unknown_types() -> None:
    with pytest.raises(UnsupportedFileType, match=r"\.pdf"):
        ParserRegistry([PdfParser()]).for_file("virus.exe")


def test_pptx_gives_one_page_per_slide_with_tables_and_notes(tmp_path: Path) -> None:
    deck = Presentation()
    first = deck.slides.add_slide(deck.slide_layouts[1])  # title and content
    first.shapes.title.text = "Water cycle"
    first.placeholders[1].text = "Evaporation, then rain"
    first.notes_slide.notes_text_frame.text = "Ask who has seen fog."
    deck.slides.add_slide(deck.slide_layouts[6])  # blank: only pictures, no text
    third = deck.slides.add_slide(deck.slide_layouts[6])
    table = third.shapes.add_table(2, 2, Inches(1), Inches(1), Inches(4), Inches(1)).table
    for (row, col), text in {(0, 0): "Month", (0, 1): "Rain", (1, 0): "June", (1, 1): "90"}.items():
        table.cell(row, col).text = text
    path = tmp_path / "lesson.pptx"
    deck.save(str(path))

    pages = PptxParser().parse(str(path))

    assert [page.number for page in pages] == [1, 3]
    assert pages[0].text == (
        "Water cycle\nEvaporation, then rain\nSpeaker notes: Ask who has seen fog."
    )
    assert pages[1].text == "Month | Rain\nJune | 90"


def test_pptx_that_is_not_a_presentation_is_unreadable(tmp_path: Path) -> None:
    path = tmp_path / "broken.pptx"
    path.write_bytes(b"PK\x03\x04 not really a zip")

    with pytest.raises(FileUnreadable):
        PptxParser().parse(str(path))


def test_big_picture_is_scaled_down_for_the_vision_model(tmp_path: Path) -> None:
    pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 4000, 1000), False)  # type: ignore
    pixmap.clear_with(200)  # type: ignore[no-untyped-call]
    path = tmp_path / "photo.png"
    pixmap.save(str(path))  # type: ignore[no-untyped-call]

    png = PageImager().image(str(path))

    picture = pymupdf.Pixmap(png)  # type: ignore[no-untyped-call]
    assert (picture.width, picture.height) == (VISION_MAX_SIDE_PX, VISION_MAX_SIDE_PX // 4)


def test_pdf_pages_are_rendered_up_to_the_limit(tmp_path: Path) -> None:
    path = make_pdf(tmp_path / "scan.pdf", ["", "", ""])

    assert len(PageImager().pdf_pages(path, max_pages=2)) == 2


def test_a_webp_picture_becomes_a_scaled_png(tmp_path: Path) -> None:
    path = tmp_path / "photo.webp"
    Image.new("RGB", (4000, 1000), (200, 10, 10)).save(path, format="WEBP")

    png = PageImager().image(str(path))

    picture = pymupdf.Pixmap(png)  # type: ignore[no-untyped-call]
    assert (picture.width, picture.height) == (VISION_MAX_SIDE_PX, VISION_MAX_SIDE_PX // 4)


def test_a_file_named_webp_that_is_not_a_picture_is_refused(tmp_path: Path) -> None:
    path = tmp_path / "fake.webp"
    path.write_bytes(b"RIFF\x00\x00\x00\x00WAVEfmt ")

    with pytest.raises(FileUnreadable):
        PageImager().image(str(path))

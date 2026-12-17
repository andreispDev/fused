"""Placeholders are found and filled even when Word splits them, in tables and headers too."""

import io

import pytest
from docx import Document

from app.core.errors import InvalidTemplate
from app.providers.documents.docx_templates import DocxTemplateEngine

engine = DocxTemplateEngine()


def make_docx() -> bytes:
    document = Document()
    greeting = document.add_paragraph("Dear ")
    for piece in ("{{na", "me", "}},"):  # how Word often stores a typed placeholder
        run = greeting.add_run(piece)
    run.bold = True
    document.add_paragraph("Your leave from {{ start date }} to {{end date}} is approved.")
    table = document.add_table(rows=1, cols=2)
    table.cell(0, 0).text = "Amount"
    table.cell(0, 1).text = "{{amount}}"
    document.sections[0].header.paragraphs[0].text = "Ref {{reference}}"
    document.add_paragraph("Signed, Ms. Cruz, HR Officer")
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


def text_of(docx: bytes) -> str:
    document = Document(io.BytesIO(docx))
    cells = [cell.text for row in document.tables[0].rows for cell in row.cells]
    header = document.sections[0].header.paragraphs[0].text
    return "\n".join([p.text for p in document.paragraphs] + cells + [header])


def test_fields_are_listed_once_in_order_even_when_split() -> None:
    assert engine.fields(make_docx()) == ["name", "start date", "end date", "amount", "reference"]


def test_every_placeholder_is_filled_and_the_rest_is_kept() -> None:
    values = {"name": "Ana", "start date": "5 Jan", "end date": "9 Jan", "amount": "1,200"}
    values["reference"] = "HR-7"

    text = text_of(engine.fill(make_docx(), values))

    assert "Dear Ana," in text
    assert "Your leave from 5 Jan to 9 Jan is approved." in text
    assert "1,200" in text and "Ref HR-7" in text
    assert "{{" not in text


def test_a_field_without_a_value_stays_a_placeholder() -> None:
    text = text_of(engine.fill(make_docx(), {"name": "Ana"}))

    assert "Dear Ana," in text and "{{amount}}" in text


def test_a_value_that_looks_like_a_placeholder_is_not_filled_again() -> None:
    text = text_of(engine.fill(make_docx(), {"name": "{{amount}}", "amount": "5"}))

    assert "Dear {{amount}}," in text


def test_the_filled_text_keeps_the_style_where_the_placeholder_started() -> None:
    filled = Document(io.BytesIO(engine.fill(make_docx(), {"name": "Ana"})))
    runs = filled.paragraphs[0].runs

    assert [run.text for run in runs] == ["Dear ", "Ana", "", ","]
    assert runs[1].bold is not True and runs[3].bold is True


def test_marked_text_becomes_a_field() -> None:
    marked, count = engine.mark(make_docx(), "Ms. Cruz", "signer")

    assert count == 1
    assert "signer" in engine.fields(marked)
    assert "Signed, {{signer}}, HR Officer" in text_of(marked)


def test_a_file_that_is_not_word_is_refused() -> None:
    with pytest.raises(InvalidTemplate):
        engine.fields(b"not a word file")

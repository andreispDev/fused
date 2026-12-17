"""Fills {{placeholders}} in Word files with python-docx, keeping fonts, tables and layout.

Word often splits typed text into several runs ("{{na" + "me}}"), so a placeholder is found in the
paragraph's joined text and replaced across the runs it covers. The new text takes the style of
the run where the placeholder starts. A template is only text: nothing in it can run as code.
"""

import io
import re
import zipfile
from collections.abc import Callable, Iterator, Mapping, Sequence

from docx import Document
from docx.document import Document as DocxDocument
from docx.opc.exceptions import PackageNotFoundError
from docx.table import Table
from docx.text.paragraph import Paragraph
from docx.text.run import Run

from app.core.constants import MAX_FIELD_NAME
from app.core.errors import InvalidTemplate

PLACEHOLDER = re.compile(r"\{\{\s*([A-Za-z][\w .-]{0," + str(MAX_FIELD_NAME - 1) + r"}?)\s*\}\}")
Replacer = Callable[[str], str | None]  # field name -> new text, or None to leave it


def _table_paragraphs(tables: Sequence[Table]) -> Iterator[Paragraph]:
    for table in tables:
        for row in table.rows:
            for cell in row.cells:
                yield from cell.paragraphs
                yield from _table_paragraphs(cell.tables)


def _parts(document: DocxDocument) -> Iterator[Paragraph]:
    """Every paragraph: the body, tables (also nested ones), headers and footers."""
    yield from document.paragraphs
    yield from _table_paragraphs(document.tables)
    for section in document.sections:
        for part in (
            section.header,
            section.first_page_header,
            section.even_page_header,
            section.footer,
            section.first_page_footer,
            section.even_page_footer,
        ):
            if part.is_linked_to_previous:
                continue
            yield from part.paragraphs
            yield from _table_paragraphs(part.tables)


def _replace_span(runs: Sequence[Run], start: int, end: int, new: str) -> None:
    """Put `new` in place of characters start..end of the joined runs."""
    position, placed = 0, False
    for run in runs:
        text = run.text
        run_start, run_end = position, position + len(text)
        position = run_end
        if run_end <= start or run_start >= end:
            continue
        before = text[: max(0, start - run_start)]
        after = text[end - run_start :] if end < run_end else ""
        run.text = before + ("" if placed else new) + after
        placed = True


def _replace_in(paragraph: Paragraph, replacer: Replacer) -> int:
    """Replace each placeholder the replacer has text for; returns how many."""
    runs, cursor, count = paragraph.runs, 0, 0
    while match := PLACEHOLDER.search("".join(run.text for run in runs), cursor):
        new = replacer(match.group(1).strip())
        if new is None:
            cursor = match.end()
            continue
        _replace_span(runs, match.start(), match.end(), new)
        cursor, count = match.start() + len(new), count + 1
    return count


def _open(docx: bytes) -> DocxDocument:
    try:
        return Document(io.BytesIO(docx))
    except (PackageNotFoundError, zipfile.BadZipFile, KeyError, ValueError) as exc:
        raise InvalidTemplate() from exc


def _save(document: DocxDocument) -> bytes:
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


class DocxTemplateEngine:
    """Implements TemplateEngine."""

    def fields(self, docx: bytes) -> list[str]:
        """The placeholder names, in the order they first appear."""
        found: dict[str, None] = {}
        for paragraph in _parts(_open(docx)):
            for match in PLACEHOLDER.finditer(paragraph.text):
                found.setdefault(match.group(1).strip(), None)
        return list(found)

    def paragraphs(self, docx: bytes) -> list[str]:
        """The template's lines of text (to pick the parts that should become fields)."""
        return [p.text for p in _parts(_open(docx)) if p.text.strip()]

    def fill(self, docx: bytes, values: Mapping[str, str]) -> bytes:
        """A copy with each placeholder that has a value replaced by it."""
        document = _open(docx)
        for paragraph in _parts(document):
            _replace_in(paragraph, values.get)
        return _save(document)

    def mark(self, docx: bytes, text: str, field: str) -> tuple[bytes, int]:
        """A copy where every exact `text` inside one paragraph becomes {{field}}."""
        document, count = _open(docx), 0
        pattern = re.compile(re.escape(text))
        for paragraph in _parts(document):
            joined = "".join(run.text for run in paragraph.runs)
            for match in reversed(list(pattern.finditer(joined))):
                _replace_span(paragraph.runs, match.start(), match.end(), "{{" + field + "}}")
                count += 1
        return _save(document), count

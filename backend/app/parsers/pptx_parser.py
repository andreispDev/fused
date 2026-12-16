"""PPTX → one Page per slide: its text, tables and speaker notes."""

import zipfile

from pptx import Presentation
from pptx.exc import PackageNotFoundError
from pptx.shapes.autoshape import Shape
from pptx.shapes.graphfrm import GraphicFrame
from pptx.slide import Slide

from app.core.constants import UNREADABLE_FILE_MESSAGE
from app.core.errors import FileUnreadable
from app.domain.models import Page
from app.parsers.base import non_empty_pages


def _shape_texts(slide: Slide) -> list[str]:
    texts: list[str] = []
    for shape in slide.shapes:
        if isinstance(shape, Shape) and shape.has_text_frame:  # text boxes and placeholders
            texts.append(shape.text_frame.text)
        if isinstance(shape, GraphicFrame) and shape.has_table:
            rows = shape.table.rows
            texts.extend(" | ".join(cell.text.strip() for cell in row.cells) for row in rows)
    return texts


def _slide_text(slide: Slide) -> str:
    texts = _shape_texts(slide)
    if slide.has_notes_slide:
        notes = slide.notes_slide.notes_text_frame
        if notes is not None and notes.text.strip():
            texts.append(f"Speaker notes: {notes.text}")
    return "\n".join(texts)


class PptxParser:
    """Reads every slide in order; page number = slide number."""

    extensions: tuple[str, ...] = (".pptx",)

    def parse(self, path: str) -> list[Page]:
        """Slides with text. Empty slides (only pictures) are skipped."""
        try:
            presentation = Presentation(path)
        except (PackageNotFoundError, zipfile.BadZipFile, KeyError, ValueError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc
        return non_empty_pages([_slide_text(slide) for slide in presentation.slides])

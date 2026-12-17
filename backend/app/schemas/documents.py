"""Letters, templates and Word / Excel export: request and response bodies."""

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.core.constants import (
    MAX_DOCUMENT_TITLE,
    MAX_EXPORT_BLOCKS,
    MAX_FIELD_NAME,
    MAX_FIELD_VALUE,
    MAX_FIELDS,
    MAX_FILL_REQUEST,
    MAX_LETTER_HTML,
)
from app.domain.documents import BlockKind

Title = Annotated[str, StringConstraints(max_length=MAX_DOCUMENT_TITLE)]
FieldName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=MAX_FIELD_NAME,
        pattern=r"^[A-Za-z][\w .-]*$",
    ),
]
Cell = Annotated[str, StringConstraints(max_length=MAX_FIELD_VALUE)]


class LetterIn(BaseModel):
    """A new letter."""

    title: Title = ""
    html: str = Field(default="", max_length=MAX_LETTER_HTML)


class LetterUpdate(BaseModel):
    """Change a letter: only the fields sent change."""

    title: Title | None = None
    html: str | None = Field(default=None, max_length=MAX_LETTER_HTML)


class LetterOut(BaseModel):
    """A letter."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    html: str
    created_at: datetime
    updated_at: datetime


class TemplateOut(BaseModel):
    """A template and the fields it asks for."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    fields: list[str]
    created_at: datetime


class TemplateText(BaseModel):
    """The template's lines, to pick text that should become a field."""

    paragraphs: list[str]


class MarkFieldIn(BaseModel):
    """Turn this exact text of the template into {{field}}."""

    text: str = Field(min_length=1, max_length=MAX_FIELD_VALUE)
    field: FieldName


class FillIn(BaseModel):
    """The value of each field (blank ones are left as they are)."""

    values: dict[FieldName, Cell] = Field(max_length=MAX_FIELDS)


class SuggestIn(BaseModel):
    """What the letter is for, in the user's words; the Writer fills the fields from it."""

    request: str = Field(min_length=1, max_length=MAX_FILL_REQUEST)


class SuggestOut(BaseModel):
    """The Writer's values for the fields it could fill."""

    values: dict[str, str]


class RunIn(BaseModel):
    """A piece of text with one style."""

    text: Cell
    bold: bool = False
    italic: bool = False
    underline: bool = False


class BlockIn(BaseModel):
    """One block of a document to export."""

    kind: BlockKind
    runs: list[RunIn] = Field(default_factory=list, max_length=MAX_FIELDS * 10)
    level: int = Field(default=1, ge=1, le=6)
    rows: list[list[Cell]] = Field(default_factory=list)


class WordExportIn(BaseModel):
    """A document to save as Word."""

    title: Title = ""
    blocks: list[BlockIn] = Field(max_length=MAX_EXPORT_BLOCKS)


class ExcelExportIn(BaseModel):
    """Tables to save as Excel, one sheet each."""

    title: Title = ""
    tables: list[list[list[Cell]]] = Field(min_length=1, max_length=MAX_FIELDS)

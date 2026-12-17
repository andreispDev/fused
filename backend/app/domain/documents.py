"""Letters, Word templates and exported documents (pure Python, no framework imports)."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from typing import Protocol

Table = Sequence[Sequence[str]]


class BlockKind(StrEnum):
    """One kind of line or block in an exported document."""

    HEADING = "heading"
    PARAGRAPH = "paragraph"
    BULLET = "bullet"
    NUMBER = "number"
    QUOTE = "quote"
    CODE = "code"
    TABLE = "table"


@dataclass(frozen=True)
class Run:
    """A piece of text with one style."""

    text: str
    bold: bool = False
    italic: bool = False
    underline: bool = False


@dataclass(frozen=True)
class Block:
    """A heading, paragraph, list item, quote, code block or table of a document."""

    kind: BlockKind
    runs: tuple[Run, ...] = ()
    level: int = 1  # heading level
    rows: tuple[tuple[str, ...], ...] = ()  # table cells, the first row is the header


@dataclass(frozen=True)
class Letter:
    """A letter written in the rich-text editor (kept as the editor's HTML)."""

    id: str
    title: str
    html: str
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class Template:
    """An uploaded Word file with {{placeholders}} (its bytes are kept on disk)."""

    id: str
    name: str
    fields: tuple[str, ...]
    created_at: datetime


class LetterRepository(Protocol):
    """Stores letters (title and HTML sealed like chat text)."""

    def list_all(self) -> list[Letter]: ...

    def get(self, letter_id: str) -> Letter | None: ...

    def save(self, letter: Letter) -> Letter: ...

    def delete(self, letter_id: str) -> bool: ...

    def delete_all(self) -> int: ...


class TemplateRepository(Protocol):
    """Stores what is known about each template (name and fields sealed)."""

    def list_all(self) -> list[Template]: ...

    def get(self, template_id: str) -> Template | None: ...

    def save(self, template: Template) -> Template: ...

    def delete(self, template_id: str) -> bool: ...

    def delete_all(self) -> int: ...


class TemplateEngine(Protocol):
    """Reads and fills {{placeholders}} in a Word file, keeping its layout."""

    def fields(self, docx: bytes) -> list[str]: ...

    def paragraphs(self, docx: bytes) -> list[str]: ...

    def fill(self, docx: bytes, values: Mapping[str, str]) -> bytes: ...

    def mark(self, docx: bytes, text: str, field: str) -> tuple[bytes, int]: ...


class DocumentWriter(Protocol):
    """Makes Word and Excel files."""

    def word(self, blocks: Sequence[Block]) -> bytes: ...

    def excel(self, tables: Sequence[Table]) -> bytes: ...

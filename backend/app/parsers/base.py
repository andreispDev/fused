"""Small helpers every parser uses. The FileParser protocol itself is in domain/interfaces.py."""

import re

from app.domain.models import Page

_SPACES = re.compile(r"[ \t ]+")
_BLANK_LINES = re.compile(r"\n{3,}")


def clean_text(text: str) -> str:
    """Collapse runs of spaces and blank lines; strip the ends."""
    lines = (_SPACES.sub(" ", line).strip() for line in text.replace("\r", "").split("\n"))
    return _BLANK_LINES.sub("\n\n", "\n".join(lines)).strip()


def non_empty_pages(texts: list[str]) -> list[Page]:
    """Number the texts from 1 and keep the ones that still have text after cleaning."""
    pages = (Page(number=index, text=clean_text(text)) for index, text in enumerate(texts, 1))
    return [page for page in pages if page.text]

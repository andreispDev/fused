"""Edits a model proposes, placed in a file's text only where they match exactly once."""

import difflib
import hashlib
from collections.abc import Iterable
from pathlib import PurePosixPath

from app.core.constants import CHANGE_DIFF_CONTEXT, WORKSPACE_TEXT_EXTENSIONS
from app.core.errors import NotEditable
from app.domain.workspace import Edit

_CRLF = "\r\n"


def is_editable(path: str) -> bool:
    """Text files can be changed; documents (PDF, Word, ...) are only read."""
    return PurePosixPath(path).suffix.lower() in WORKSPACE_TEXT_EXTENSIONS


def sha256(data: bytes) -> str:
    """The file's fingerprint: a change is applied or undone only on the version it was made for."""
    return hashlib.sha256(data).hexdigest()


def newline_of(data: bytes) -> str:
    """Windows or Unix line ends, so a changed file keeps its own."""
    return _CRLF if _CRLF.encode() in data else "\n"


def editable_text(data: bytes, relative: str) -> str:
    """The text with \\n line ends, or NotEditable if it isn't UTF-8 text."""
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise NotEditable(f"{relative} isn't UTF-8 text, so the app won't change it.") from exc
    if "\x00" in text:
        raise NotEditable(f"{relative} looks like a binary file, so the app won't change it.")
    return text.replace(_CRLF, "\n")


def to_bytes(text: str, newline: str) -> bytes:
    """Back to the file's own line ends."""
    return text.replace("\n", newline).encode("utf-8")


def _place(text: str, edit: Edit) -> str | None:
    """The text with one edit in it, or None if `find` is missing or not unique."""
    for find in dict.fromkeys((edit.find, edit.find.strip())):  # small models add stray spaces
        if find and text.count(find) == 1:
            return text.replace(find, edit.replace if find == edit.find else edit.replace.strip())
    return None


def apply_edits(text: str, edits: Iterable[Edit]) -> tuple[str, int]:
    """The new text, and how many edits were placed (the rest are dropped)."""
    placed = 0
    for edit in edits:
        changed = _place(text, edit)
        if changed is not None and changed != text:
            text, placed = changed, placed + 1
    return text, placed


def diff_lines(before: str, after: str, relative: str) -> list[str]:
    """A unified diff (the lines start with ' ', '-', '+' or '@@')."""
    lines = difflib.unified_diff(
        before.splitlines(),
        after.splitlines(),
        f"a/{relative}",
        f"b/{relative}",
        n=CHANGE_DIFF_CONTEXT,
        lineterm="",
    )
    return [line for line in lines if not line.startswith(("---", "+++"))]

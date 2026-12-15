"""Pages → chunks small enough to embed. A chunk never crosses a page, so its page is exact.

Sizes are in tokens, estimated as characters / CHARS_PER_TOKEN (good enough, no tokenizer).
Text is split at line breaks first (keeps paragraphs and table rows whole), then at sentence
ends, and only as a last resort in the middle of a word.
"""

import re

from app.core.constants import CHARS_PER_TOKEN, CHUNK_OVERLAP_TOKENS
from app.domain.models import Chunk, Page

_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


def _hard_split(text: str, max_chars: int) -> list[str]:
    return [text[i : i + max_chars] for i in range(0, len(text), max_chars)]


def _pieces(text: str, max_chars: int) -> list[str]:
    """Lines, with any line longer than max_chars cut into sentences (or hard pieces)."""
    pieces: list[str] = []
    for line in text.split("\n"):
        if len(line) <= max_chars:
            pieces.append(line)
            continue
        for sentence in _SENTENCE_END.split(line):
            pieces.extend(_hard_split(sentence, max_chars))
    return pieces


def _tail(text: str, max_chars: int) -> str:
    """The end of `text` (at most max_chars), starting at a word boundary."""
    if len(text) <= max_chars:
        return text
    tail = text[-max_chars:]
    space = tail.find(" ")
    return tail[space + 1 :] if space != -1 else tail


def split_text(text: str, max_chars: int, overlap_chars: int) -> list[str]:
    """Pack pieces into chunks of at most max_chars; each chunk starts with the last one's tail."""
    chunks: list[str] = []
    current = ""
    for piece in _pieces(text, max_chars):
        if current and len(current) + 1 + len(piece) > max_chars:
            chunks.append(current)
            current = _tail(current, overlap_chars)
            if len(current) + 1 + len(piece) > max_chars:
                current = ""
        current = f"{current}\n{piece}" if current else piece
    if current.strip():
        chunks.append(current)
    return [chunk.strip() for chunk in chunks if chunk.strip()]


def chunk_pages(file_id: str, pages: list[Page], chunk_tokens: int) -> list[Chunk]:
    """Every page's chunks, numbered across the whole file."""
    max_chars = chunk_tokens * CHARS_PER_TOKEN
    overlap_chars = min(CHUNK_OVERLAP_TOKENS, chunk_tokens // 4) * CHARS_PER_TOKEN
    texts = [
        (page.number, text)
        for page in pages
        for text in split_text(page.text, max_chars, overlap_chars)
    ]
    return [
        Chunk(file_id=file_id, page=number, chunk_index=index, text=text)
        for index, (number, text) in enumerate(texts)
    ]

"""Decides whether a Document-mode message is a whole-document job or a question."""

import re

from app.core.constants import INTENT_MAX_WORDS
from app.domain.enums import DocumentTask

# Checked in order: "key points" before "summary", so "summarize the key points" lists points.
_PATTERNS: list[tuple[DocumentTask, re.Pattern[str]]] = [
    (DocumentTask.TABLES, re.compile(r"\b(extract|pull|get|list|show|copy)\b.*\btables?\b")),
    (DocumentTask.KEY_POINTS, re.compile(r"\b(key|main) (points|ideas?|takeaways)\b")),
    (DocumentTask.SUMMARY, re.compile(r"summar|overview|\btl;?dr\b|\bgist\b")),
]


def detect_task(text: str) -> DocumentTask | None:
    """The whole-document job a short request asks for, or None for a normal question."""
    words = text.split()
    if not words or len(words) > INTENT_MAX_WORDS:
        return None
    lowered = text.lower()
    for task, pattern in _PATTERNS:
        if pattern.search(lowered):
            return task
    return None

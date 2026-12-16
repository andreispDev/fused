"""Decides whether a Document-mode message is a whole-document job or a question."""

import re

from app.core.constants import INTENT_MAX_WORDS
from app.domain.enums import DocumentTask

# Words that mean the whole imported file: "it", "this", "the pdf", "this document", ...
_THE_FILE = r"(it|this|that|(this|the|that) (file|document|doc|pdf|text|paper|report|attachment))"

# Checked in order: "key points" before "summary", so "summarize the key points" lists points.
_PATTERNS: list[tuple[DocumentTask, re.Pattern[str]]] = [
    (DocumentTask.TABLES, re.compile(r"\b(extract|pull|get|list|show|copy)\b.*\btables?\b")),
    (DocumentTask.KEY_POINTS, re.compile(r"\b(key|main) (points|ideas?|takeaways)\b")),
    (DocumentTask.SUMMARY, re.compile(r"summar|overview|\btl;?dr\b|\bgist\b")),
    # "What is this about?" matches no single passage well: the gate or the model would refuse.
    (DocumentTask.SUMMARY, re.compile(r"\bwhat\b.*\babout\W*$")),
    (DocumentTask.SUMMARY, re.compile(rf"\b(tell|talk|teach)\b.*\babout {_THE_FILE}\W*$")),
    (DocumentTask.SUMMARY, re.compile(rf"^\W*(describe|explain) {_THE_FILE}\W*$")),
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

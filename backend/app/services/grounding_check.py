"""After a Document-mode answer: numbers and sentences the file's passages don't back up.

A small model sometimes changes a number ("-2 weeks") or adds a claim of its own. This
check is plain text matching (no extra model call), so it costs nothing and runs offline.
"""

import re
from dataclasses import dataclass

from app.core.constants import (
    GROUNDING_MIN_SENTENCE_WORDS,
    GROUNDING_MIN_WORD_OVERLAP,
    GROUNDING_QUOTE_CHARS,
    GROUNDING_STOP_WORDS,
    UNSUPPORTED_CLAIM_LINE,
    UNSUPPORTED_NOTE_TITLE,
    UNSUPPORTED_NUMBER_LINE,
)
from app.prompts.document import DOCUMENT_SCENARIO_HEADING

# A number, with a minus sign only when it stands alone ("-2", not the dash in "1-4").
_NUMBER = re.compile(r"(?<![\w.,:-])-?\d+(?:[.,:]\d+)*")
_PAGE_TAG = re.compile(r"\[p\.\s*\d+\]")
_LIST_MARK = re.compile(r"^\s*(?:#+\s*)?\d+[.)]\s", re.MULTILINE)
_HTML = re.compile(r"<[^>]+>")
_WORD = re.compile(r"[a-z]+")
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
_ANALOGY = re.compile(r"\b(analogy|scenario)\b", re.IGNORECASE)


@dataclass(frozen=True)
class Unsupported:
    """What the answer says that the passages don't."""

    numbers: list[str]
    sentences: list[str]

    @property
    def found(self) -> bool:
        """True when there is something to warn about."""
        return bool(self.numbers or self.sentences)


def check_answer(answer: str, passages: list[str]) -> Unsupported:
    """Numbers and uncited sentences of `answer` that the passages don't contain."""
    source = " ".join(passages)
    checked = _without_analogy(answer)
    return Unsupported(_new_numbers(checked, source), _new_sentences(checked, source))


def warning_note(found: Unsupported) -> str:
    """The note added under the answer ("" when everything was found)."""
    if not found.found:
        return ""
    lines = [UNSUPPORTED_NUMBER_LINE.format(number=n) for n in found.numbers]
    lines += [UNSUPPORTED_CLAIM_LINE.format(sentence=_quote(s)) for s in found.sentences]
    return UNSUPPORTED_NOTE_TITLE + "\n".join(lines)


def _without_analogy(answer: str) -> str:
    """The answer minus its analogy, which may be made up.

    As a section it ends at the next heading; as a labelled paragraph, at the next blank line.
    """
    kept: list[str] = []
    skip_until: str | None = None  # "heading" or "paragraph"
    seen_text = False
    for line in answer.splitlines():
        is_heading = line.lstrip().startswith("#")
        if _starts_analogy(line):
            skip_until, seen_text = ("heading" if is_heading else "paragraph"), False
            continue
        if skip_until == "paragraph" and not line.strip() and seen_text:
            skip_until = None
        if skip_until and is_heading:
            skip_until = None
        if skip_until:
            seen_text = seen_text or bool(line.strip())
            continue
        kept.append(line)
    return "\n".join(kept)


def _starts_analogy(line: str) -> bool:
    """The analogy's heading or label (the model often shortens it to "🏀 Analogy")."""
    text = line.strip().lstrip("#").strip()
    if line.lstrip().startswith("#"):
        return _ANALOGY.search(text) is not None
    return text.startswith(("Analogy", "**Analogy", DOCUMENT_SCENARIO_HEADING))


def _new_numbers(answer: str, source: str) -> list[str]:
    text = _LIST_MARK.sub(" ", _PAGE_TAG.sub(" ", _HTML.sub(" ", answer)))
    known = {_plain(n) for n in _NUMBER.findall(source)}
    new = [n for n in _NUMBER.findall(text) if _plain(n) not in known]
    return list(dict.fromkeys(new))


def _plain(number: str) -> str:
    return number.replace(",", "")


def _new_sentences(answer: str, source: str) -> list[str]:
    source_words = {_stem(w) for w in _WORD.findall(source.lower())}
    flagged = []
    for sentence in _sentences(answer):
        words = [
            _stem(w)
            for w in _WORD.findall(sentence.lower())
            if len(w) > 2 and w not in GROUNDING_STOP_WORDS
        ]
        if len(words) < GROUNDING_MIN_SENTENCE_WORDS:
            continue
        overlap = sum(w in source_words for w in words) / len(words)
        if overlap < GROUNDING_MIN_WORD_OVERLAP:
            flagged.append(sentence)
    return flagged


def _sentences(answer: str) -> list[str]:
    """Plain sentences without a page tag; headings, quiz answers and tables are skipped."""
    lines = [
        line
        for line in _HTML.sub(" ", answer).splitlines()
        if line.strip() and not line.lstrip().startswith(("#", "|", ">"))
    ]
    parts = _SENTENCE_END.split(" ".join(line.strip(" -*") for line in lines))
    return [p.strip() for p in parts if p.strip() and not _PAGE_TAG.search(p)]


def _stem(word: str) -> str:
    return word[:-1] if len(word) > 3 and word.endswith("s") else word


def _quote(sentence: str) -> str:
    if len(sentence) <= GROUNDING_QUOTE_CHARS:
        return sentence
    return sentence[:GROUNDING_QUOTE_CHARS].rsplit(" ", 1)[0] + "…"

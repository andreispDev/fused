"""Finds where each grammar suggestion sits in the user's text (the model gives no offsets)."""

import re
from difflib import SequenceMatcher

from app.core.constants import GRAMMAR_MATCH_MIN_RATIO, GRAMMAR_UNEXPLAINED_REASON
from app.domain.models import GrammarIssue, GrammarSuggestion

Span = tuple[int, int]


def _find(text: str, original: str, start: int) -> Span | None:
    """Exact match first, then ignoring case."""
    for haystack, needle in ((text, original), (text.lower(), original.lower())):
        index = haystack.find(needle, start)
        if index != -1:
            return index, index + len(needle)
    return None


def _fuzzy(text: str, original: str) -> Span | None:
    """Closest region when the model changed the quoted words a little (spaces, punctuation)."""
    matcher = SequenceMatcher(None, text, original, autojunk=False)
    blocks = [block for block in matcher.get_matching_blocks() if block.size > 0]
    if not blocks:
        return None
    matched = sum(b.size for b in blocks)
    start, end = blocks[0].a, blocks[-1].a + blocks[-1].size
    too_spread = end - start > 2 * len(original)
    if matched / len(original) < GRAMMAR_MATCH_MIN_RATIO or too_spread:
        return None
    return start, end


def _locate(text: str, original: str, cursor: int) -> Span | None:
    # Suggestions usually come in reading order, so look after the previous one first.
    return _find(text, original, cursor) or _find(text, original, 0) or _fuzzy(text, original)


def _overlaps(span: Span, taken: list[Span]) -> bool:
    return any(span[0] < end and start < span[1] for start, end in taken)


def _words(text: str) -> list[re.Match[str]]:
    return list(re.finditer(r"\S+", text))


def _changed_regions(text: str, corrected: str) -> list[tuple[Span, str]]:
    """Word-level differences: (span in text, replacement words)."""
    old, new = _words(text), _words(corrected)
    matcher = SequenceMatcher(None, [w[0] for w in old], [w[0] for w in new], autojunk=False)
    regions: list[tuple[Span, str]] = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal" or not old:
            continue
        added = [w[0] for w in new[j1:j2]]
        if i1 == i2:  # pure insertion: attach it to the word before (or after, at the start)
            anchor = old[i1 - 1] if i1 > 0 else old[0]
            added = [anchor[0], *added] if i1 > 0 else [*added, anchor[0]]
            i1, i2 = old.index(anchor), old.index(anchor) + 1
        regions.append(((old[i1].start(), old[i2 - 1].end()), " ".join(added)))
    return regions


def issues_from_correction(
    text: str, corrected: str, suggestions: list[GrammarSuggestion]
) -> list[GrammarIssue]:
    """One issue per change between `text` and `corrected`, explained by the model's suggestions.

    The corrected text is the single source of truth, so applying every issue gives exactly
    `corrected` and two fixes can never touch the same words.
    """
    if not corrected.strip():
        return []  # no usable reply: never suggest deleting the whole text
    explained = locate_issues(text, suggestions)
    issues: list[GrammarIssue] = []
    for (start, end), words in _changed_regions(text, corrected):
        reasons = [e.reason for e in explained if _overlaps((start, end), [(e.start, e.end)])]
        reason = " ".join(dict.fromkeys(r for r in reasons if r)) or GRAMMAR_UNEXPLAINED_REASON
        issues.append(GrammarIssue(text[start:end], words, reason, start, end))
    return issues


def locate_issues(text: str, suggestions: list[GrammarSuggestion]) -> list[GrammarIssue]:
    """Issues with start/end offsets into `text`; ones that can't be placed are dropped."""
    issues: list[GrammarIssue] = []
    taken: list[Span] = []
    cursor = 0
    for item in suggestions:
        if not item.original.strip() or item.original == item.suggestion:
            continue
        span = _locate(text, item.original, cursor)
        if span is None or _overlaps(span, taken):
            continue
        start, end = span
        issues.append(GrammarIssue(text[start:end], item.suggestion, item.reason, start, end))
        taken.append(span)
        cursor = end
    return sorted(issues, key=lambda issue: issue.start)

"""What of a chat's past the model sees: no refusals to copy, short older answers."""

from dataclasses import replace

from app.core.constants import HISTORY_CUT_MARKER, HISTORY_OLD_ANSWER_CHARS, NOT_IN_DOCUMENT
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn


def is_refusal(turn: ChatTurn) -> bool:
    """True for the fixed "not in the document" answer."""
    return turn.role == MessageRole.ASSISTANT and turn.content.strip() == NOT_IN_DOCUMENT


def without_refusals(turns: list[ChatTurn]) -> list[ChatTurn]:
    """Drop each refusal and the question it answered.

    A small model that sees the refusal a few times starts to give it for every question.
    """
    kept: list[ChatTurn] = []
    for turn in turns:
        if is_refusal(turn):
            if kept and kept[-1].role == MessageRole.USER:
                kept.pop()
            continue
        kept.append(turn)
    return kept


def shorten_old_answers(turns: list[ChatTurn]) -> list[ChatTurn]:
    """Keep only the start of every answer but the newest, so more of a long chat fits."""
    answers = [i for i, turn in enumerate(turns) if turn.role == MessageRole.ASSISTANT]
    newest = answers[-1] if answers else -1
    return [
        _cut(turn) if turn.role == MessageRole.ASSISTANT and i != newest else turn
        for i, turn in enumerate(turns)
    ]


def chat_memory(turns: list[ChatTurn]) -> list[ChatTurn]:
    """The history the model gets for the next answer."""
    return shorten_old_answers(without_refusals(turns))


def _cut(turn: ChatTurn) -> ChatTurn:
    if len(turn.content) <= HISTORY_OLD_ANSWER_CHARS:
        return turn
    return replace(turn, content=turn.content[:HISTORY_OLD_ANSWER_CHARS] + HISTORY_CUT_MARKER)

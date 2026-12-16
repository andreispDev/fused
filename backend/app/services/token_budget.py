"""Keeps every prompt inside the model's context window (Settings -> Model -> context window).

When a prompt is longer than the window, Ollama silently drops its START, which is where
the teaching instructions are. So the app trims first: oldest chat messages go, the system
prompt and the new question always stay.
"""

import logging
import math
from dataclasses import replace

from app.core.constants import (
    ANSWER_RESERVE_MAX_SHARE,
    ANSWER_TOKEN_RESERVE,
    MESSAGE_OVERHEAD_TOKENS,
    PROMPT_CHARS_PER_TOKEN,
    TRIMMED_TEXT_MARKER,
)
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn

logger = logging.getLogger(__name__)


def estimate_tokens(text: str) -> int:
    """A safe guess of how many tokens a message uses (no tokenizer is needed offline)."""
    return math.ceil(len(text) / PROMPT_CHARS_PER_TOKEN) + MESSAGE_OVERHEAD_TOKENS


def prompt_budget(num_ctx: int) -> int:
    """Tokens the prompt may use: the window minus room for the answer."""
    return num_ctx - min(ANSWER_TOKEN_RESERVE, num_ctx // ANSWER_RESERVE_MAX_SHARE)


def _shorten(turn: ChatTurn, max_tokens: int) -> ChatTurn:
    """Keep the start and the end of a very long message (the request is often at the end)."""
    keep = max(0, int((max_tokens - MESSAGE_OVERHEAD_TOKENS) * PROMPT_CHARS_PER_TOKEN))
    keep -= len(TRIMMED_TEXT_MARKER)
    if keep <= 0 or len(turn.content) <= keep:
        return turn
    half = keep // 2
    content = turn.content[:half] + TRIMMED_TEXT_MARKER + turn.content[-half:]
    return replace(turn, content=content)


def fit_to_context(messages: list[ChatTurn], num_ctx: int) -> list[ChatTurn]:
    """[system, *history, question] trimmed to fit: oldest history first, then the question."""
    if len(messages) < 2:
        return messages
    system, *history, question = messages
    room = prompt_budget(num_ctx) - estimate_tokens(system.content)
    question = _shorten(question, room)
    room -= estimate_tokens(question.content)
    kept: list[ChatTurn] = []
    for turn in reversed(history):
        room -= estimate_tokens(turn.content)
        if room < 0:
            break
        kept.insert(0, turn)
    if len(kept) == len(history):
        return [system, *kept, question]
    while kept and kept[0].role != MessageRole.USER:  # don't start with half a question/answer
        kept.pop(0)
    logger.info("Context window: left out %d older messages", len(history) - len(kept))
    return [system, *kept, question]

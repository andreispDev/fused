"""Fake GrammarChecker: replays scripted replies (a GrammarReplyInvalid raises it)."""

from app.core.errors import GrammarReplyInvalid
from app.domain.models import ChatTurn, GenerationOptions, GrammarResult


class FakeGrammarChecker:
    """Implements GrammarChecker. Replies are used in order; the last one repeats."""

    def __init__(self, *replies: GrammarResult | GrammarReplyInvalid) -> None:
        self.replies = list(replies) or [GrammarResult(corrected="")]
        self.calls: list[tuple[list[ChatTurn], GenerationOptions]] = []

    async def check(self, messages: list[ChatTurn], options: GenerationOptions) -> GrammarResult:
        """The next scripted reply."""
        self.calls.append((messages, options))
        reply = self.replies[min(len(self.calls), len(self.replies)) - 1]
        if isinstance(reply, GrammarReplyInvalid):
            raise reply
        return reply

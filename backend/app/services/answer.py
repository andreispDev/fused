"""What an answerer returns: the token stream, its mode and the passages it used."""

from collections.abc import AsyncIterator
from dataclasses import dataclass, field

from app.domain.enums import ChatMode
from app.domain.models import Progress, ScoredChunk

# A piece of answer text, or a progress step of a long job (shown, never saved).
AnswerPart = str | Progress


async def _once(text: str) -> AsyncIterator[AnswerPart]:
    yield text


@dataclass(frozen=True)
class Answer:
    """A streamed answer. `sources` are the file passages it was built from (Document mode)."""

    tokens: AsyncIterator[AnswerPart]
    mode: ChatMode
    sources: list[ScoredChunk] = field(default_factory=list)

    @classmethod
    def fixed(cls, text: str, mode: ChatMode) -> "Answer":
        """A fixed reply, streamed as one token, with no LLM call (e.g. the refusal)."""
        return cls(tokens=_once(text), mode=mode)

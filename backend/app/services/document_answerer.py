"""Document mode: answers a question using only the passages of one file."""

import re
from collections.abc import AsyncIterator, Mapping
from dataclasses import dataclass

from app.core.constants import (
    EMBED_QUERY_PREFIXES,
    NOT_IN_DOCUMENT,
    VAGUE_FOLLOW_UP_MAX_WORDS,
)
from app.domain.enums import ChatMode, ClarityExtra
from app.domain.interfaces import LLM, Embedder, VectorStore
from app.domain.models import ChatContext, ScoredChunk
from app.prompts.builder import PromptBuilder
from app.schemas.settings import UserSettings
from app.services.answer import Answer, AnswerPart
from app.services.grounding_check import check_answer, warning_note


@dataclass(frozen=True)
class DocumentQuestion:
    """A question about a chat's files (id -> name), with earlier questions for follow-ups."""

    text: str
    files: Mapping[str, str]
    earlier: tuple[str, ...] = ()
    extras: tuple[ClarityExtra, ...] = ()
    context: ChatContext = ChatContext()


# Short questions that point back at the last answer instead of naming a topic.
_VAGUE = re.compile(
    r"\b(that|this|it|those|these|them|more|again|elaborate|explain|why|how so|example|examples"
    r"|first|second|third|last|other|simpler|clearer)\b",
    re.IGNORECASE,
)


def is_vague_follow_up(text: str) -> bool:
    """True for "explain that more", "why?", "and the second one?"."""
    return len(text.split()) <= VAGUE_FOLLOW_UP_MAX_WORDS and _VAGUE.search(text) is not None


def as_search_query(text: str, model: str) -> str:
    """The question as the embedding model expects a search question ("nomic-embed-text:v1.5")."""
    prefix = EMBED_QUERY_PREFIXES.get(model.split(":", 1)[0], "")
    return prefix + text


async def with_grounding_note(
    tokens: AsyncIterator[str], passages: list[ScoredChunk]
) -> AsyncIterator[AnswerPart]:
    """The answer, then a "Double-check" note if it has numbers or claims the file lacks."""
    parts: list[str] = []
    async for token in tokens:
        parts.append(token)
        yield token
    note = warning_note(check_answer("".join(parts), [p.chunk.text for p in passages]))
    if note:
        yield note


def best_per_chunk(results: list[list[ScoredChunk]], top_k: int) -> list[ScoredChunk]:
    """Results of several searches as one list: each chunk once, with its best score."""
    best: dict[tuple[str, int], ScoredChunk] = {}
    for found in results:
        for passage in found:
            key = (passage.chunk.file_id, passage.chunk.chunk_index)  # unique across files
            if key not in best or passage.score > best[key].score:
                best[key] = passage
    return sorted(best.values(), key=lambda p: p.score, reverse=True)[:top_k]


class DocumentAnswerer:
    """Retrieve → relevance gate → strict prompt → stream (CLAUDE.md hard rule 2)."""

    def __init__(self, embedder: Embedder, store: VectorStore, llm: LLM, prompts: PromptBuilder):
        self._embedder = embedder
        self._store = store
        self._llm = llm
        self._prompts = prompts

    async def answer(
        self, question: DocumentQuestion, settings: UserSettings, *, simpler: bool = False
    ) -> Answer:
        """The grounded answer, or the fixed refusal if nothing in the file is relevant."""
        passages = await self._retrieve(question, settings)
        if not self._is_relevant(passages, settings.document.threshold):
            return Answer.fixed(NOT_IN_DOCUMENT, ChatMode.DOCUMENT)  # the LLM is never called
        messages = self._prompts.document(
            question.text,
            passages,
            settings,
            simpler=simpler,
            extras=question.extras,
            earlier_questions=question.earlier,
            file_names=question.files,
            context=question.context,
        )
        options = settings.model.generation_options(settings.model.doc_temperature)
        tokens = with_grounding_note(self._llm.stream(messages, options), passages)
        return Answer(tokens, ChatMode.DOCUMENT, passages)

    async def _retrieve(
        self, question: DocumentQuestion, settings: UserSettings
    ) -> list[ScoredChunk]:
        # A follow-up ("explain more", "and the second one?") says little on its own, so it is
        # also searched together with the question before it.
        queries = [question.text]
        if question.earlier:
            queries.append(f"{question.earlier[-1]}\n{question.text}")
            if is_vague_follow_up(question.text):  # "explain that more": about the last question
                queries.append(question.earlier[-1])
        model = settings.model.embedding_model
        vectors = await self._embedder.embed([as_search_query(q, model) for q in queries], model)
        top_k = settings.document.top_k
        file_ids = list(question.files)  # one search over every file of the chat
        results = [await self._store.search(file_ids, v, top_k) for v in vectors]
        return best_per_chunk(results, top_k)

    @staticmethod
    def _is_relevant(passages: list[ScoredChunk], threshold: float) -> bool:
        return bool(passages) and max(p.score for p in passages) >= threshold

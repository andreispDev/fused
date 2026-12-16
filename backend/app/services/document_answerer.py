"""Document mode: answers a question using only the passages of one file."""

from app.core.constants import NOT_IN_DOCUMENT
from app.domain.enums import ChatMode
from app.domain.interfaces import LLM, Embedder, VectorStore
from app.domain.models import ScoredChunk
from app.prompts.builder import PromptBuilder
from app.schemas.settings import UserSettings
from app.services.answer import Answer


class DocumentAnswerer:
    """Retrieve → relevance gate → strict prompt → stream (CLAUDE.md hard rule 2)."""

    def __init__(self, embedder: Embedder, store: VectorStore, llm: LLM, prompts: PromptBuilder):
        self._embedder = embedder
        self._store = store
        self._llm = llm
        self._prompts = prompts

    async def answer(
        self, question: str, file_id: str, settings: UserSettings, *, simpler: bool = False
    ) -> Answer:
        """The grounded answer, or the fixed refusal if nothing in the file is relevant."""
        passages = await self._retrieve(question, file_id, settings)
        if not self._is_relevant(passages, settings.document.threshold):
            return Answer.fixed(NOT_IN_DOCUMENT, ChatMode.DOCUMENT)  # the LLM is never called
        messages = self._prompts.document(question, passages, settings, simpler=simpler)
        options = settings.model.generation_options(settings.model.doc_temperature)
        return Answer(self._llm.stream(messages, options), ChatMode.DOCUMENT, passages)

    async def _retrieve(
        self, question: str, file_id: str, settings: UserSettings
    ) -> list[ScoredChunk]:
        [vector] = await self._embedder.embed([question], settings.model.embedding_model)
        return await self._store.search(file_id, vector, settings.document.top_k)

    @staticmethod
    def _is_relevant(passages: list[ScoredChunk], threshold: float) -> bool:
        return bool(passages) and max(p.score for p in passages) >= threshold

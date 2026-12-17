"""What a project remembers: facts stored sealed, found by meaning for each question."""

from dataclasses import replace

from app.core.constants import (
    PROJECT_FACT_MAX_CHARS,
    PROJECT_FACT_MIN_SCORE,
    PROJECT_FACTS_ALL,
    PROJECT_FACTS_SHOWN_TO_LEARNER,
    PROJECT_FACTS_TOP_K,
    PROJECT_MAX_FACTS,
)
from app.core.errors import FactNotFound
from app.domain.interfaces import Embedder, FactIndex, FactRepository
from app.domain.models import MemoryFact, new_id, utc_now
from app.services.document_answerer import as_search_query


def clean_fact(text: str) -> str:
    """One line, trimmed, at most PROJECT_FACT_MAX_CHARS."""
    return " ".join(text.split())[:PROJECT_FACT_MAX_CHARS]


class ProjectMemory:
    """Stores, changes and finds a project's facts. `model` is the embedding model to use."""

    def __init__(self, facts: FactRepository, index: FactIndex, embedder: Embedder) -> None:
        self._facts = facts
        self._index = index
        self._embedder = embedder

    def facts_of(self, project_id: str) -> list[MemoryFact]:
        """Every fact of the project, oldest first."""
        return self._facts.list_for_project(project_id)

    async def add(
        self, project_id: str, text: str, model: str, source: str | None = None
    ) -> MemoryFact | None:
        """Remember one fact (None if it is empty, already known, or the project is full)."""
        cleaned, known = clean_fact(text), self.facts_of(project_id)
        if not cleaned or len(known) >= PROJECT_MAX_FACTS:
            return None
        if any(fact.text.casefold() == cleaned.casefold() for fact in known):
            return None
        fact = MemoryFact(new_id(), project_id, cleaned, utc_now(), source_conversation_id=source)
        await self._index_fact(fact, model)
        return self._facts.save(fact)

    async def change(
        self, project_id: str, fact_id: str, model: str, *, text: str | None, pinned: bool | None
    ) -> MemoryFact:
        """Edit a fact's text and/or pin it (pinned facts go with every question)."""
        fact = self._own(project_id, fact_id)
        if text is not None and clean_fact(text):
            fact = replace(fact, text=clean_fact(text))
            await self._index_fact(fact, model)
        if pinned is not None:
            fact = replace(fact, pinned=pinned)
        return self._facts.save(fact)

    async def forget(self, project_id: str, fact_ids: list[str]) -> None:
        """Delete facts of this project (ids of other projects are ignored)."""
        own = {fact.id for fact in self.facts_of(project_id)}
        doomed = [fact_id for fact_id in fact_ids if fact_id in own]
        await self._index.delete(doomed)
        for fact_id in doomed:
            self._facts.delete(fact_id)

    async def forget_project(self, project_id: str) -> None:
        """Delete everything a project remembers (the project itself is being deleted)."""
        await self.forget(project_id, [fact.id for fact in self.facts_of(project_id)])

    async def relevant(self, project_id: str, question: str, model: str) -> tuple[str, ...]:
        """The facts to give the model: all of a small project; else pinned + best matches."""
        facts = self.facts_of(project_id)
        if len(facts) <= PROJECT_FACTS_ALL:
            return tuple(fact.text for fact in facts)
        matched = set(await self._matching(project_id, question, model, PROJECT_FACTS_TOP_K))
        return tuple(fact.text for fact in facts if fact.pinned or fact.id in matched)

    async def similar(self, project_id: str, message: str, model: str) -> list[MemoryFact]:
        """Known facts close to a new message, so learning can update them instead of copying."""
        facts = self.facts_of(project_id)
        if len(facts) <= PROJECT_FACTS_SHOWN_TO_LEARNER:
            return facts
        ids = await self._matching(project_id, message, model, PROJECT_FACTS_SHOWN_TO_LEARNER)
        by_id = {fact.id: fact for fact in facts}
        return [by_id[fact_id] for fact_id in ids if fact_id in by_id]

    async def _matching(self, project_id: str, text: str, model: str, top_k: int) -> list[str]:
        [vector] = await self._embedder.embed([as_search_query(text, model)], model)
        found = await self._index.search(project_id, vector, top_k)
        return [fact_id for fact_id, score in found if score >= PROJECT_FACT_MIN_SCORE]

    async def _index_fact(self, fact: MemoryFact, model: str) -> None:
        [vector] = await self._embedder.embed([fact.text], model)
        await self._index.add(fact.id, fact.project_id, vector)

    def _own(self, project_id: str, fact_id: str) -> MemoryFact:
        fact = self._facts.get(fact_id)
        if fact is None or fact.project_id != project_id:
            raise FactNotFound(fact_id)
        return fact

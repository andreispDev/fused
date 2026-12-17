"""ProjectMemory: small projects give every fact; bigger ones only pinned and matching facts."""

from app.core.constants import PROJECT_FACTS_ALL
from app.domain.models import MemoryFact
from app.services.project_memory import ProjectMemory
from tests.fakes.fake_fact_index import FakeFactIndex

MODEL = "nomic-embed-text"
TOPICS = ("basketball", "nurse", "garden")


class TopicEmbedder:
    """One dimension per topic word, so a question matches the facts that share its topic."""

    async def embed(self, texts: list[str], model: str) -> list[list[float]]:
        return [[1.0 if topic in text.lower() else 0.0 for topic in TOPICS] for text in texts]


class MemoryFacts:
    """An in-memory FactRepository."""

    def __init__(self) -> None:
        self.rows: dict[str, MemoryFact] = {}

    def list_for_project(self, project_id: str) -> list[MemoryFact]:
        return [fact for fact in self.rows.values() if fact.project_id == project_id]

    def get(self, fact_id: str) -> MemoryFact | None:
        return self.rows.get(fact_id)

    def save(self, fact: MemoryFact) -> MemoryFact:
        self.rows[fact.id] = fact
        return fact

    def delete(self, fact_id: str) -> bool:
        return self.rows.pop(fact_id, None) is not None


def make() -> ProjectMemory:
    return ProjectMemory(MemoryFacts(), FakeFactIndex(), TopicEmbedder())


async def test_a_small_project_gives_every_fact() -> None:
    memory = make()
    await memory.add("p1", "Ana is a nurse.", MODEL)
    await memory.add("p1", "James plays basketball.", MODEL)

    assert await memory.relevant("p1", "Tell me about gardens", MODEL) == (
        "Ana is a nurse.",
        "James plays basketball.",
    )


async def test_a_big_project_gives_pinned_and_matching_facts_only() -> None:
    memory = make()
    for n in range(PROJECT_FACTS_ALL):
        await memory.add("p1", f"Plant {n} grows in the garden.", MODEL)
    nurse = await memory.add("p1", "Ana is a nurse.", MODEL)
    pinned = await memory.add("p1", "The user's team is the Giants.", MODEL)
    assert nurse and pinned
    await memory.change("p1", pinned.id, MODEL, text=None, pinned=True)

    facts = await memory.relevant("p1", "Is Ana a nurse?", MODEL)

    assert facts == ("Ana is a nurse.", "The user's team is the Giants.")


async def test_other_projects_facts_are_never_touched() -> None:
    memory = make()
    fact = await memory.add("p1", "Ana is a nurse.", MODEL)
    assert fact

    await memory.forget("p2", [fact.id])

    assert [f.text for f in memory.facts_of("p1")] == ["Ana is a nurse."]

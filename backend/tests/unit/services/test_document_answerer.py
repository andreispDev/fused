"""DocumentAnswerer: the relevance gate decides whether the LLM is called at all."""

from app.core.constants import NOT_IN_DOCUMENT
from app.domain.enums import ChatMode
from app.domain.models import Chunk
from app.prompts.builder import PromptBuilder
from app.schemas.settings import DocumentSettings, UserSettings
from app.services.answer import Answer
from app.services.document_answerer import DocumentAnswerer
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore

SETTINGS = UserSettings(document=DocumentSettings(threshold=0.45, top_k=3))


async def make(scores: list[float], llm: FakeLLM) -> DocumentAnswerer:
    store = FakeVectorStore(scores=scores)
    chunks = [Chunk("f1", page, page, f"Fact on page {page}.") for page in range(1, 6)]
    await store.add("f1", chunks, [[1.0, 1.0]] * len(chunks))
    return DocumentAnswerer(FakeEmbedder(), store, llm, PromptBuilder())


async def text_of(answer: Answer) -> str:
    return "".join([part async for part in answer.tokens if isinstance(part, str)])


async def test_relevant_passages_are_sent_to_the_llm_with_doc_temperature() -> None:
    llm = FakeLLM(tokens=["Plants ", "[p. 1]"])
    answerer = await make([0.8, 0.5, 0.3], llm)

    answer = await answerer.answer("What do plants do?", "f1", SETTINGS)

    assert await text_of(answer) == "Plants [p. 1]"
    assert answer.mode == ChatMode.DOCUMENT
    assert [s.chunk.page for s in answer.sources] == [1, 2, 3]  # top_k = 3
    [(_, options)] = llm.stream_calls
    assert options.temperature == SETTINGS.model.doc_temperature


async def test_nothing_relevant_refuses_without_calling_the_llm() -> None:
    llm = FakeLLM()
    answerer = await make([0.44, 0.3, 0.2], llm)

    answer = await answerer.answer("Who won the World Cup?", "f1", SETTINGS)

    assert await text_of(answer) == NOT_IN_DOCUMENT
    assert answer.sources == []
    assert llm.stream_calls == []


async def test_a_file_with_no_passages_refuses() -> None:
    llm = FakeLLM()
    answerer = DocumentAnswerer(FakeEmbedder(), FakeVectorStore(), llm, PromptBuilder())

    answer = await answerer.answer("Anything?", "missing", SETTINGS)

    assert await text_of(answer) == NOT_IN_DOCUMENT
    assert llm.stream_calls == []


async def test_the_gate_uses_the_best_score_not_the_first() -> None:
    answerer = await make([0.2, 0.9], FakeLLM())

    answer = await answerer.answer("Question", "f1", SETTINGS)

    assert len(answer.sources) == 2

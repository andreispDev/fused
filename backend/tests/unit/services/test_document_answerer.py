"""DocumentAnswerer: the relevance gate decides whether the LLM is called at all."""

from app.core.constants import NOT_IN_DOCUMENT
from app.domain.enums import ChatMode, ClarityExtra
from app.domain.models import Chunk
from app.prompts.builder import PromptBuilder
from app.schemas.settings import DocumentSettings, UserSettings
from app.services.answer import Answer
from app.services.document_answerer import (
    DocumentAnswerer,
    DocumentQuestion,
    as_search_query,
    is_vague_follow_up,
)
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore

FILES = {"f1": "a.pdf"}  # file id -> name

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

    answer = await answerer.answer(DocumentQuestion("What do plants do?", FILES), SETTINGS)

    assert await text_of(answer) == "Plants [p. 1]"
    assert answer.mode == ChatMode.DOCUMENT
    assert [s.chunk.page for s in answer.sources] == [1, 2, 3]  # top_k = 3
    [(_, options)] = llm.stream_calls
    assert options.temperature == SETTINGS.model.doc_temperature


async def test_nothing_relevant_refuses_without_calling_the_llm() -> None:
    llm = FakeLLM()
    answerer = await make([0.44, 0.3, 0.2], llm)

    answer = await answerer.answer(DocumentQuestion("Who won the World Cup?", FILES), SETTINGS)

    assert await text_of(answer) == NOT_IN_DOCUMENT
    assert answer.sources == []
    assert llm.stream_calls == []


async def test_a_file_with_no_passages_refuses() -> None:
    llm = FakeLLM()
    answerer = DocumentAnswerer(FakeEmbedder(), FakeVectorStore(), llm, PromptBuilder())

    answer = await answerer.answer(DocumentQuestion("Anything?", {"missing": "a.pdf"}), SETTINGS)

    assert await text_of(answer) == NOT_IN_DOCUMENT
    assert llm.stream_calls == []


async def test_the_gate_uses_the_best_score_not_the_first() -> None:
    answerer = await make([0.2, 0.9], FakeLLM())

    answer = await answerer.answer(DocumentQuestion("Question", FILES), SETTINGS)

    assert len(answer.sources) == 2


async def test_a_follow_up_is_also_searched_with_the_question_before_it() -> None:
    llm = FakeLLM()
    answerer = await make([0.8], llm)
    question = DocumentQuestion("And the second one?", FILES, earlier=("What are the two rules?",))

    await text_of(await answerer.answer(question, SETTINGS))

    embedder = answerer._embedder
    assert isinstance(embedder, FakeEmbedder)
    assert embedder.calls[-1] == [
        "search_query: And the second one?",
        "search_query: What are the two rules?\nAnd the second one?",
        "search_query: What are the two rules?",  # vague alone: the last question is searched too
    ]
    assert "What are the two rules?" in llm.stream_calls[0][0][-1].content


async def test_ticked_extras_are_asked_for_in_the_prompt() -> None:
    llm = FakeLLM()
    answerer = await make([0.8], llm)
    question = DocumentQuestion("What do plants do?", FILES, extras=(ClarityExtra.TABLE,))

    await text_of(await answerer.answer(question, SETTINGS))

    assert "Markdown table" in llm.stream_calls[0][0][-1].content


def test_vague_follow_ups_are_told_apart_from_new_questions() -> None:
    assert is_vague_follow_up("Explain that more")
    assert is_vague_follow_up("why?")
    assert not is_vague_follow_up("What is the bakery's wifi password?")


def test_only_models_that_know_the_prefix_get_it() -> None:
    assert as_search_query("Hi?", "nomic-embed-text:latest") == "search_query: Hi?"
    assert as_search_query("Hi?", "mxbai-embed-large") == "Hi?"


async def test_a_number_the_file_lacks_gets_a_double_check_note() -> None:
    llm = FakeLLM(tokens=["Ask -7 weeks before ", "[p. 1]."])
    answerer = await make([0.8], llm)

    text = await text_of(await answerer.answer(DocumentQuestion("When?", FILES), SETTINGS))

    assert text.startswith("Ask -7 weeks before [p. 1].")
    assert "Double-check" in text and "**-7**" in text

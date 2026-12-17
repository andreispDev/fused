import re

from app.core.constants import (
    NO_TABLES_MESSAGE,
    NOT_IN_DOCUMENT,
    SUMMARY_COMBINE_PROGRESS,
)
from app.domain.enums import DocumentTask, SummaryStyle
from app.domain.models import ChatTurn, Chunk, Progress
from app.prompts.builder import PromptBuilder
from app.prompts.summary import STYLE_TEXT
from app.schemas.settings import DocumentSettings, ModelSettings, UserSettings
from app.services.answer import Answer
from app.services.summary_service import SummaryService, group_by_size
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore

FILES = {"f1": "a.pdf"}  # file id -> name

SECTION_CHARS = 3000 * 4  # default settings: 3000 tokens per section


def note_for_pages(messages: list[ChatTurn]) -> str:
    """A fake map result that says which pages it read."""
    pages = re.findall(r"^\[p\. (\d+)\]$", messages[-1].content, re.MULTILINE)
    return "note " + ",".join(pages)


async def make(chunks: list[Chunk], llm: FakeLLM) -> SummaryService:
    store = FakeVectorStore()
    await store.add("f1", chunks, [[1.0]] * len(chunks))
    return SummaryService(store, llm, PromptBuilder())


def chunk(page: int, size: int = 10) -> Chunk:
    return Chunk("f1", page, page, "x" * size)


async def drain(answer: Answer) -> tuple[list[Progress], str]:
    steps: list[Progress] = []
    text: list[str] = []
    async for part in answer.tokens:
        if isinstance(part, Progress):
            steps.append(part)
        else:
            text.append(part)
    return steps, "".join(text)


def test_group_by_size_packs_consecutive_items() -> None:
    assert group_by_size([4, 4, 4, 9, 1], lambda n: n, 8) == [[4, 4], [4], [9], [1]]


async def test_a_short_file_is_summarized_in_one_call() -> None:
    llm = FakeLLM(tokens=["# Title"])
    service = await make([chunk(1), chunk(2)], llm)

    steps, text = await drain(await service.run(DocumentTask.SUMMARY, FILES, UserSettings()))

    assert (steps, text) == ([], "# Title")
    assert llm.complete_calls == []
    [(messages, options)] = llm.stream_calls
    assert "[p. 1]" in messages[-1].content and "[p. 2]" in messages[-1].content
    assert STYLE_TEXT[SummaryStyle.DETAILED] in messages[-1].content
    assert options.temperature == UserSettings().model.doc_temperature


async def test_a_long_file_is_mapped_per_section_with_progress_then_reduced() -> None:
    llm = FakeLLM(tokens=["Summary"], complete_with=note_for_pages)
    chunks = [chunk(page, SECTION_CHARS // 2) for page in range(1, 7)]  # 2 chunks per section
    service = await make(chunks, llm)

    settings = UserSettings(model=ModelSettings(num_ctx=8192))  # sections of SECTION_CHARS
    steps, text = await drain(await service.run(DocumentTask.SUMMARY, FILES, settings))

    assert text == "Summary"
    assert [(s.done, s.total) for s in steps] == [(1, 3), (2, 3), (3, 3), (3, 3)]
    assert steps[0].message == "Summarizing section 1/3…"
    assert steps[-1].message == SUMMARY_COMBINE_PROGRESS
    assert len(llm.complete_calls) == 3
    reduce_prompt = llm.stream_calls[0][0][-1].content
    assert reduce_prompt.index("note 1,2") < reduce_prompt.index("note 3,4")
    assert reduce_prompt.index("note 3,4") < reduce_prompt.index("note 5,6")


async def test_key_points_are_always_bullets() -> None:
    llm = FakeLLM()
    service = await make([chunk(1)], llm)
    settings = UserSettings(document=DocumentSettings(summary_style=SummaryStyle.SHORT))

    await drain(await service.run(DocumentTask.KEY_POINTS, FILES, settings))

    assert STYLE_TEXT[SummaryStyle.BULLETS] in llm.stream_calls[0][0][-1].content


async def test_notes_too_long_for_one_call_are_merged_first() -> None:
    llm = FakeLLM(complete_with=lambda messages: "n" * 1500)
    settings = UserSettings(model=ModelSettings(num_ctx=2048))  # 1024 tokens = 4096 chars
    service = await make([chunk(page, 4000) for page in range(1, 4)], llm)

    await drain(await service.run(DocumentTask.SUMMARY, FILES, settings))

    assert len(llm.complete_calls) == 3 + 2  # 3 sections, then 2 merges of the notes


async def test_tables_are_copied_in_order_and_sections_without_tables_skipped() -> None:
    answers = {"1": "| a |\n|---|\n| 1 |", "2": "NONE", "3": "| b |\n|---|\n| 2 |"}
    llm = FakeLLM(complete_with=lambda m: answers[note_for_pages(m).split()[1]])
    service = await make([chunk(page, SECTION_CHARS) for page in range(1, 4)], llm)

    steps, text = await drain(await service.run(DocumentTask.TABLES, FILES, UserSettings()))

    assert text == answers["1"] + "\n\n" + answers["3"]
    assert [s.done for s in steps] == [1, 2, 3]
    assert llm.stream_calls == []


async def test_no_tables_found() -> None:
    llm = FakeLLM(completion="NONE")
    service = await make([chunk(1)], llm)

    _, text = await drain(await service.run(DocumentTask.TABLES, FILES, UserSettings()))

    assert text == NO_TABLES_MESSAGE


async def test_a_file_without_chunks_gets_the_refusal() -> None:
    llm = FakeLLM()
    service = await make([], llm)

    _, text = await drain(await service.run(DocumentTask.SUMMARY, FILES, UserSettings()))

    assert text == NOT_IN_DOCUMENT
    assert llm.stream_calls == llm.complete_calls == []

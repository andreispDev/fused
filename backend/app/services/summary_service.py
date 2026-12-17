"""Whole-document jobs: summary and key points (map-reduce), and table extraction (map only)."""

import asyncio
from collections.abc import AsyncIterator, Callable, Mapping, Sequence
from typing import TypeVar

from app.core.constants import (
    CHARS_PER_TOKEN,
    NO_TABLES_MESSAGE,
    NOT_IN_DOCUMENT,
    SUMMARY_COMBINE_PROGRESS,
    SUMMARY_MAP_CONCURRENCY,
    SUMMARY_SECTION_PROGRESS,
    SUMMARY_SECTION_TOKENS,
    TABLES_SECTION_PROGRESS,
)
from app.domain.enums import ChatMode, DocumentTask, SummaryStyle
from app.domain.interfaces import LLM, VectorStore
from app.domain.models import ChatTurn, Chunk, GenerationOptions, Progress
from app.prompts.builder import PromptBuilder
from app.prompts.summary import NO_TABLE_MARKER
from app.schemas.settings import UserSettings
from app.services.answer import Answer, AnswerPart

Section = list[Chunk]
T = TypeVar("T")


def group_by_size(items: Sequence[T], size: Callable[[T], int], max_size: int) -> list[list[T]]:
    """Consecutive items packed into groups of at most `max_size` (a bigger item goes alone)."""
    groups: list[list[T]] = []
    current: list[T] = []
    used = 0
    for item in items:
        if current and used + size(item) > max_size:
            groups.append(current)
            current, used = [], 0
        current.append(item)
        used += size(item)
    if current:
        groups.append(current)
    return groups


class SummaryService:
    """Reads every chunk of a file, in order, and writes one grounded result for the whole file."""

    def __init__(self, store: VectorStore, llm: LLM, prompts: PromptBuilder) -> None:
        self._store = store
        self._llm = llm
        self._prompts = prompts

    async def run(
        self, task: DocumentTask, files: Mapping[str, str], settings: UserSettings
    ) -> Answer:
        """The summary, key points or tables of the files (id -> name), with progress steps."""
        sections: list[Section] = []
        max_chars = self._section_chars(settings)
        for file_id in files:  # a section never mixes two files
            chunks = await self._store.chunks(file_id)
            sections += group_by_size(chunks, lambda chunk: len(chunk.text), max_chars)
        if not sections:
            return Answer.fixed(NOT_IN_DOCUMENT, ChatMode.DOCUMENT)
        if task == DocumentTask.TABLES:
            return Answer(self._tables(sections, settings), ChatMode.DOCUMENT)
        style = SummaryStyle.BULLETS if task == DocumentTask.KEY_POINTS else None
        names = files if len(files) > 1 else {}
        parts = self._summarize(sections, style or settings.document.summary_style, settings, names)
        return Answer(parts, ChatMode.DOCUMENT)

    async def _summarize(
        self,
        sections: list[Section],
        style: SummaryStyle,
        settings: UserSettings,
        names: Mapping[str, str],
    ) -> AsyncIterator[AnswerPart]:
        learning, options = settings.learning, self._options(settings)
        notes = [self._prompts.passages(sections[0])]  # one section: summarize the text itself
        if len(sections) > 1:
            notes = [""] * len(sections)

            def build(section: Section) -> list[ChatTurn]:
                return self._prompts.summary_notes(section, learning)

            async for done, (index, text) in self._map(sections, build, options):
                name = names.get(sections[index][0].file_id)
                notes[index] = self._prompts.file_notes(name, text) if name else text
                yield Progress(
                    SUMMARY_SECTION_PROGRESS.format(done=done, total=len(sections)),
                    done,
                    len(sections),
                )
            yield Progress(SUMMARY_COMBINE_PROGRESS, len(sections), len(sections))
            notes = await self._fit(notes, settings)
        async for token in self._llm.stream(self._prompts.summary(notes, style, learning), options):
            yield token

    async def _fit(self, notes: list[str], settings: UserSettings) -> list[str]:
        """Merge notes in rounds until they fit one reduce call (only very long files need it)."""
        max_chars = self._section_chars(settings)
        while len(notes) > 1 and sum(len(note) for note in notes) > max_chars:
            batches = group_by_size(notes, len, max_chars)
            merged = [
                await self._llm.complete(
                    self._prompts.summary(batch, SummaryStyle.BULLETS, settings.learning),
                    self._options(settings),
                )
                for batch in batches
            ]
            if len(merged) >= len(notes):
                break  # each note is already bigger than one call: stop rather than loop forever
            notes = merged
        return notes

    async def _tables(
        self, sections: list[Section], settings: UserSettings
    ) -> AsyncIterator[AnswerPart]:
        found = [""] * len(sections)

        def build(section: Section) -> list[ChatTurn]:
            return self._prompts.tables(section, settings.learning)

        async for done, (index, text) in self._map(sections, build, self._options(settings)):
            found[index] = "" if text.strip().startswith(NO_TABLE_MARKER) else text.strip()
            yield Progress(
                TABLES_SECTION_PROGRESS.format(done=done, total=len(sections)), done, len(sections)
            )
        tables = [text for text in found if text]
        yield "\n\n".join(tables) if tables else NO_TABLES_MESSAGE

    async def _map(
        self,
        sections: list[Section],
        build: Callable[[Section], list[ChatTurn]],
        options: GenerationOptions,
    ) -> AsyncIterator[tuple[int, tuple[int, str]]]:
        """Run one LLM call per section, a few at a time; yield (count done, (index, text))."""
        limit = asyncio.Semaphore(SUMMARY_MAP_CONCURRENCY)

        async def one(index: int, section: Section) -> tuple[int, str]:
            async with limit:
                return index, await self._llm.complete(build(section), options)

        tasks = [asyncio.create_task(one(i, section)) for i, section in enumerate(sections)]
        try:
            for done, next_result in enumerate(asyncio.as_completed(tasks), start=1):
                yield done, await next_result
        finally:
            for task in tasks:  # Stop or an error: don't leave calls running in the background
                task.cancel()

    @staticmethod
    def _section_chars(settings: UserSettings) -> int:
        # At most half the context window, so the prompt and the notes always fit beside it.
        tokens = min(SUMMARY_SECTION_TOKENS, settings.model.num_ctx // 2)
        return tokens * CHARS_PER_TOKEN

    @staticmethod
    def _options(settings: UserSettings) -> GenerationOptions:
        return settings.model.generation_options(settings.model.doc_temperature)

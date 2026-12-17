"""After a message, updates what is remembered: about the user, or about the chat's project."""

import asyncio
import json
import logging
import re
from collections.abc import Coroutine
from dataclasses import dataclass, replace
from typing import Any

from app.core.constants import MEMORY_MAX_TOKENS, MEMORY_TEMPERATURE
from app.core.errors import AppError
from app.domain.interfaces import LLM
from app.domain.models import GenerationOptions
from app.prompts.builder import PromptBuilder
from app.prompts.memory import NAME_FACT
from app.schemas.settings import ModelSettings
from app.services.project_memory import ProjectMemory
from app.services.statement_check import is_statement
from app.services.user_memory import UserMemory

logger = logging.getLogger(__name__)

# Cheap check first, so most messages ("how do I...?") cost no extra model call.
_ABOUT_ME = re.compile(
    r"\b(?:my name|call me"
    r"|(?:i'?m|i am) (?:called|named|a|an|from|not|no longer|\d+)"
    r"|i (?:live|work|study|teach|like|love|hate|prefer|enjoy|speak)"
    r"|i (?:don'?t|do not) (?:like|live|work|study|eat)"
    r"|my (?:age|job|work|school|class|grade|birthday|hobby|hobbies|favou?rite|goal|dream"
    r"|exam|course|wife|husband|son|daughter|kids|mom|dad|mother|father|dog|cat)"
    # Asking to remember or forget something.
    r"|remember (?:that|this|me|my|i)|don'?t forget|keep in mind"
    r"|forget (?:that|this|about|my|what|everything)"
    # Filipino / Taglish.
    r"|ako si|ako ay|pangalan ko|tawagin mo|taga|nakatira ako|nag-?aaral ako|estudyante ako"
    r"|trabaho ko|mahilig ako|hilig ko|ayoko ng|tandaan mo|alalahanin mo|kalimutan mo)\b"
    r"|\b(?:i'?m|i am) (?-i:[A-Z])\w+",  # "I'm Andrei": a capital letter, so not "I'm tired"
    re.IGNORECASE,
)


# "my name is Andrei", "call me Dre", "ako si Andrei", "pangalan ko ay Andrei".
_NAME = re.compile(
    r"\b(?:my name is|call me|ako si|ako ay si|pangalan ko(?: ay| ay si)?)\s+(?-i:([A-Z][\w'-]+))",
    re.IGNORECASE,
)


def with_stated_name(facts: list[str], message: str) -> list[str]:
    """`facts`, plus the name the message states outright if the model left it out."""
    match = _NAME.search(message)
    if match is None or any(match.group(1) in fact for fact in facts):
        return facts
    named = [fact for fact in facts if "name is" not in fact]  # a new name replaces the old
    return [NAME_FACT.format(name=match.group(1)), *named]


def is_about_the_user(message: str) -> bool:
    """True when the message seems to tell something lasting about the user."""
    return _ABOUT_ME.search(message) is not None


@dataclass(frozen=True)
class ProjectNote:
    """Where a message was written, when its chat belongs to a project."""

    project_id: str
    conversation_id: str
    purpose: str  # the project's instructions, so learning knows what matters


def parse_changes(raw: str, known: int) -> tuple[list[str], list[int]] | None:
    """(facts to add, 0-based places of known facts to remove) from the model's JSON reply."""
    try:
        body = json.loads(raw)
    except ValueError:
        return None
    if not isinstance(body, dict):
        return None
    adds = [str(fact) for fact in body.get("add", []) if isinstance(fact, str)]
    removes = [n - 1 for n in body.get("remove", []) if isinstance(n, int) and 0 < n <= known]
    return adds, removes


def parse_facts(raw: str) -> list[str] | None:
    """The "facts" list from the model's JSON reply, or None if the reply is not usable."""
    try:
        body = json.loads(raw)
    except ValueError:
        return None
    facts = body.get("facts") if isinstance(body, dict) else None
    if not isinstance(facts, list):
        return None
    return [str(fact) for fact in facts if isinstance(fact, str)]


class MemoryLearner:
    """Learning runs in the background; the next question waits for it, never the answer."""

    def __init__(
        self,
        llm: LLM,
        prompts: PromptBuilder,
        memory: UserMemory,
        projects: ProjectMemory | None = None,
    ) -> None:
        self._llm = llm
        self._prompts = prompts
        self._memory = memory
        self._projects = projects
        self._pending: set[asyncio.Task[None]] = set()

    def learn_later(
        self, message: str, settings: ModelSettings, project: ProjectNote | None = None
    ) -> None:
        """Learn from `message` in the background, if memory is on and it tells something.

        About the user ("I'm Ben") goes to the user's memory; any other statement in a project
        chat ("James Yap is my friend") goes to that project's memory. Questions cost nothing.
        """
        if not settings.remember_me:
            return
        if is_about_the_user(message):
            self._start(self.learn(message, settings))
        elif project is not None and self._projects is not None and is_statement(message):
            self._start(self.learn_for_project(message, settings, project))

    def _start(self, job: Coroutine[Any, Any, None]) -> None:
        task = asyncio.create_task(job)
        self._pending.add(task)
        task.add_done_callback(self._pending.discard)

    async def wait(self) -> None:
        """Let learning that is still running finish, so the next answer knows the facts."""
        if self._pending:
            await asyncio.gather(*self._pending)

    async def learn(self, message: str, settings: ModelSettings) -> None:
        """Ask the model for the updated facts and keep them. Failures change nothing."""
        options = self._options(settings)
        prompt = self._prompts.memory_update(self._memory.facts(), message)
        try:
            facts = parse_facts(await self._llm.complete(prompt, options))
        except AppError as exc:
            logger.info("Could not update the memory: %s", exc.message)
            return
        if facts is not None:
            self._memory.replace(with_stated_name(facts, message))

    async def learn_for_project(
        self, message: str, settings: ModelSettings, project: ProjectNote
    ) -> None:
        """Ask the model what the project should add or forget, and apply it."""
        if self._projects is None:
            return
        model = settings.embedding_model
        try:
            known = await self._projects.similar(project.project_id, message, model)
            prompt = self._prompts.project_memory_update(
                project.purpose, [fact.text for fact in known], message
            )
            changes = parse_changes(
                await self._llm.complete(prompt, self._options(settings)), len(known)
            )
            if changes is None:
                return
            adds, removes = changes
            await self._projects.forget(project.project_id, [known[i].id for i in removes])
            for fact in adds:
                await self._projects.add(project.project_id, fact, model, project.conversation_id)
        except AppError as exc:
            logger.info("Could not update the project memory: %s", exc.message)

    @staticmethod
    def _options(settings: ModelSettings) -> GenerationOptions:
        return replace(
            settings.generation_options(MEMORY_TEMPERATURE),
            json_mode=True,
            max_tokens=MEMORY_MAX_TOKENS,
        )

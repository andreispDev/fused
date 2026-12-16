"""After a message about the user ("I'm Andrei"), updates the facts kept for every chat."""

import asyncio
import json
import logging
import re
from dataclasses import replace

from app.core.constants import MEMORY_MAX_TOKENS, MEMORY_TEMPERATURE
from app.core.errors import AppError
from app.domain.interfaces import LLM
from app.prompts.builder import PromptBuilder
from app.schemas.settings import ModelSettings
from app.services.user_memory import UserMemory

logger = logging.getLogger(__name__)

# Cheap check first, so most messages ("how do I...?") cost no extra model call.
_ABOUT_ME = re.compile(
    r"\b(?:my name|call me"
    r"|(?:i'?m|i am) (?:called|named|a|an|from|\d+)"
    r"|i (?:live|work|study|teach|like|love|hate|prefer|enjoy|speak)"
    r"|my (?:age|job|work|school|class|grade|birthday|hobby|hobbies|favou?rite|goal|dream"
    r"|wife|husband|son|daughter|kids|dog|cat)"
    r"|forget (?:that|about me))\b"
    r"|\b(?:i'?m|i am) (?-i:[A-Z])\w+",  # "I'm Andrei": a capital letter, so not "I'm tired"
    re.IGNORECASE,
)


def is_about_the_user(message: str) -> bool:
    """True when the message seems to tell something lasting about the user."""
    return _ABOUT_ME.search(message) is not None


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

    def __init__(self, llm: LLM, prompts: PromptBuilder, memory: UserMemory) -> None:
        self._llm = llm
        self._prompts = prompts
        self._memory = memory
        self._pending: set[asyncio.Task[None]] = set()

    def learn_later(self, message: str, settings: ModelSettings) -> None:
        """Start learning from `message` if it is about the user and memory is on."""
        if not settings.remember_me or not is_about_the_user(message):
            return
        task = asyncio.create_task(self.learn(message, settings))
        self._pending.add(task)
        task.add_done_callback(self._pending.discard)

    async def wait(self) -> None:
        """Let learning that is still running finish, so the next answer knows the facts."""
        if self._pending:
            await asyncio.gather(*self._pending)

    async def learn(self, message: str, settings: ModelSettings) -> None:
        """Ask the model for the updated facts and keep them. Failures change nothing."""
        options = replace(
            settings.generation_options(MEMORY_TEMPERATURE),
            json_mode=True,
            max_tokens=MEMORY_MAX_TOKENS,
        )
        prompt = self._prompts.memory_update(self._memory.facts(), message)
        try:
            facts = parse_facts(await self._llm.complete(prompt, options))
        except AppError as exc:
            logger.info("Could not update the memory: %s", exc.message)
            return
        if facts is not None:
            self._memory.replace(facts)

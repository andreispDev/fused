"""MemoryLearner and UserMemory: when to learn, what to keep."""

import pytest

from app.core.constants import MEMORY_MAX_FACTS
from app.core.errors import OllamaUnavailable
from app.db.engine import SessionFactory
from app.domain.models import ChatTurn
from app.prompts.builder import PromptBuilder
from app.providers.crypto.aes_crypto import AesGcmCrypto
from app.repositories.secret_repo import SqlSecretRepository
from app.schemas.settings import ModelSettings
from app.services.memory_learner import (
    MemoryLearner,
    is_about_the_user,
    parse_facts,
    with_stated_name,
)
from app.services.user_memory import UserMemory, clean_facts
from app.services.vault import Vault
from tests.fakes.fake_llm import FakeLLM


@pytest.mark.parametrize(
    "message",
    [
        "I'm Andrei",
        "hi, my name is Andrei",
        "I am a nurse",
        "I live in Manila",
        "call me Dre",
        "remember that my exam is on Friday",
        "forget that I live in Manila",
        "Ako si Andrei",
        "nag-aaral ako ng nursing",
        "tandaan mo na mahilig ako sa basketball",
        "kalimutan mo yung trabaho ko",
    ],
)
def test_messages_about_the_user_are_noticed(message: str) -> None:
    assert is_about_the_user(message)


@pytest.mark.parametrize(
    "message",
    [
        "How do I bake bread?",
        "I'm tired of math",
        "What is 2+2?",
        "I have a question about fractions",
        "I don't understand this",
        "gusto ko malaman ang sagot",
    ],
)
def test_ordinary_questions_are_not(message: str) -> None:
    assert not is_about_the_user(message)


def test_parse_facts_needs_a_list() -> None:
    assert parse_facts('{"facts": ["a", 1, "b"]}') == ["a", "b"]
    assert parse_facts('{"facts": "a"}') is None
    assert parse_facts("not json") is None


def test_clean_facts_trims_and_drops_repeats() -> None:
    assert clean_facts(["  The user  is Andrei. ", "the user is andrei.", ""]) == [
        "The user is Andrei."
    ]
    assert len(clean_facts([f"fact {n}" for n in range(50)])) == MEMORY_MAX_FACTS


def memory(sessions: SessionFactory) -> UserMemory:
    return UserMemory(SqlSecretRepository(sessions, Vault(AesGcmCrypto())))


async def test_learning_keeps_the_model_list(sessions: SessionFactory) -> None:
    store = memory(sessions)
    llm = FakeLLM(completion='{"facts": ["The user\'s name is Andrei."]}')
    learner = MemoryLearner(llm, PromptBuilder(), store)

    learner.learn_later("I'm Andrei", ModelSettings())
    await learner.wait()

    assert store.facts() == ["The user's name is Andrei."]
    assert llm.complete_calls[0][1].json_mode


def offline(_turns: list[ChatTurn]) -> str:
    raise OllamaUnavailable()


async def test_a_failed_call_keeps_the_old_facts(sessions: SessionFactory) -> None:
    store = memory(sessions)
    store.replace(["The user likes chess."])
    learner = MemoryLearner(FakeLLM(complete_with=offline), PromptBuilder(), store)

    await learner.learn("I'm Andrei", ModelSettings())

    assert store.facts() == ["The user likes chess."]


def test_a_name_said_outright_is_kept_even_if_the_model_misses_it() -> None:
    assert with_stated_name(["The user studies nursing."], "Ako si Andrei, nurse ako") == [
        "The user's name is Andrei.",
        "The user studies nursing.",
    ]
    assert with_stated_name(["The user's name is Andrei."], "call me Andrei") == [
        "The user's name is Andrei."
    ]
    assert with_stated_name(["The user's name is Ben."], "my name is Dre") == [
        "The user's name is Dre."
    ]

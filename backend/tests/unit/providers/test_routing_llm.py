"""RoutingLLM: local models go to Ollama, Claude models to Anthropic (only when allowed)."""

import pytest

from app.core.errors import CloudDisabled
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.routing_llm import RoutingLLM
from tests.fakes.fake_llm import FakeLLM

TURNS = [ChatTurn(MessageRole.USER, "hi")]


def router(allowed: bool) -> RoutingLLM:
    return RoutingLLM(FakeLLM(tokens=["local"]), FakeLLM(tokens=["cloud"]), lambda: allowed)


async def answer(llm: RoutingLLM, model: str) -> str:
    options = GenerationOptions(model, 0.3, num_ctx=8192, keep_alive="5m")
    return "".join([token async for token in llm.stream(TURNS, options)])


async def test_a_local_model_is_answered_by_ollama() -> None:
    assert await answer(router(allowed=True), "qwen3:4b-instruct") == "local"


async def test_a_claude_model_is_answered_by_anthropic_when_allowed() -> None:
    assert await answer(router(allowed=True), "claude-opus-5-5") == "cloud"


async def test_a_claude_model_is_refused_while_cloud_is_off() -> None:
    with pytest.raises(CloudDisabled):
        await answer(router(allowed=False), "claude-opus-5-5")

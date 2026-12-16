"""OllamaLLM and OllamaModelCatalog against a mocked Ollama (respx)."""

import json

import httpx
import pytest
import respx

from app.core.errors import ModelNotPulled, OllamaError, OllamaUnavailable
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.llm import OllamaLLM
from app.providers.ollama.models import OllamaModelCatalog
from tests.fakes.fake_dashboard import FakeUsageRecorder

BASE_URL = "http://ollama.test"
CHAT_URL = f"{BASE_URL}/api/chat"
OPTIONS = GenerationOptions(model="phi3:3.8b", temperature=0.6, num_ctx=8192, keep_alive="5m")
MESSAGES = [ChatTurn(MessageRole.USER, "Hi")]


def ndjson(*chunks: dict[str, object]) -> str:
    return "\n".join(json.dumps(chunk) for chunk in chunks) + "\n"


def stream_chunk(text: str, done: bool = False) -> dict[str, object]:
    return {"message": {"role": "assistant", "content": text}, "done": done}


async def collect(llm: OllamaLLM) -> list[str]:
    return [token async for token in llm.stream(MESSAGES, OPTIONS)]


@respx.mock
async def test_stream_yields_tokens_and_sends_model_options() -> None:
    body = ndjson(stream_chunk("Hel"), stream_chunk("lo"), stream_chunk("", done=True))
    route = respx.post(CHAT_URL).mock(return_value=httpx.Response(200, text=body))

    tokens = await collect(OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()))

    assert tokens == ["Hel", "lo"]
    sent = json.loads(route.calls[0].request.content)
    assert sent["model"] == "phi3:3.8b"
    assert sent["stream"] is True
    assert sent["options"] == {"temperature": 0.6, "num_ctx": 8192}
    assert sent["messages"] == [{"role": "user", "content": "Hi"}]
    assert sent["think"] is False


@respx.mock
async def test_max_tokens_is_sent_as_num_predict() -> None:
    route = respx.post(CHAT_URL).mock(return_value=httpx.Response(200, json=stream_chunk("T")))
    options = GenerationOptions("phi3:3.8b", 0.2, 8192, "30m", max_tokens=24)

    await OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()).complete(MESSAGES, options)

    assert json.loads(route.calls[0].request.content)["options"]["num_predict"] == 24


@respx.mock
async def test_load_sends_no_messages_and_keeps_the_model() -> None:
    route = respx.post(CHAT_URL).mock(
        return_value=httpx.Response(200, json={"done": True, "done_reason": "load"})
    )

    await OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()).load(OPTIONS)

    sent = json.loads(route.calls[0].request.content)
    assert sent == {"model": "phi3:3.8b", "messages": [], "keep_alive": "5m"}


@respx.mock
async def test_missing_model_raises_model_not_pulled() -> None:
    error = {"error": 'model "phi3:3.8b" not found, try pulling it first'}
    respx.post(CHAT_URL).mock(return_value=httpx.Response(404, json=error))

    with pytest.raises(ModelNotPulled, match="ollama pull phi3:3.8b"):
        await collect(OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()))


@respx.mock
async def test_connection_failure_raises_ollama_unavailable() -> None:
    respx.post(CHAT_URL).mock(side_effect=httpx.ConnectError("refused"))

    with pytest.raises(OllamaUnavailable):
        await collect(OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()))


@respx.mock
async def test_error_line_in_the_middle_of_a_stream_raises_ollama_error() -> None:
    body = ndjson(stream_chunk("Hel"), {"error": "out of memory"})
    respx.post(CHAT_URL).mock(return_value=httpx.Response(200, text=body))

    with pytest.raises(OllamaError, match="out of memory"):
        await collect(OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()))


@respx.mock
async def test_complete_returns_the_whole_answer() -> None:
    route = respx.post(CHAT_URL).mock(
        return_value=httpx.Response(200, json=stream_chunk("Done!", done=True))
    )

    text = await OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()).complete(
        MESSAGES, OPTIONS
    )

    assert text == "Done!"
    assert json.loads(route.calls[0].request.content)["stream"] is False


@respx.mock
async def test_model_catalog_lists_installed_models_sorted() -> None:
    tags = {"models": [{"name": "phi3:3.8b"}, {"name": "gemma3:1b"}]}
    respx.get(f"{BASE_URL}/api/tags").mock(return_value=httpx.Response(200, json=tags))

    models = await OllamaModelCatalog(OllamaHttpClient(BASE_URL)).list_models()

    assert models == ["gemma3:1b", "phi3:3.8b"]


@respx.mock
async def test_stream_records_tokens_and_speed_from_the_last_chunk() -> None:
    last = {
        **stream_chunk("", done=True),
        "model": "phi3:3.8b",
        "prompt_eval_count": 12,
        "eval_count": 40,
        "eval_duration": 2_000_000_000,
        "total_duration": 3_500_000_000,
    }
    respx.post(CHAT_URL).mock(
        return_value=httpx.Response(200, text=ndjson(stream_chunk("Hi"), last))
    )
    usage = FakeUsageRecorder()

    await collect(OllamaLLM(OllamaHttpClient(BASE_URL), usage))

    [stats] = usage.recorded
    assert (stats.kind, stats.model, stats.prompt_tokens, stats.output_tokens) == (
        "answer",
        "phi3:3.8b",
        12,
        40,
    )
    assert (stats.eval_ms, stats.total_ms) == (2000, 3500)


@respx.mock
async def test_pictures_are_sent_as_base64_images() -> None:
    route = respx.post(CHAT_URL).mock(
        return_value=httpx.Response(200, json=stream_chunk("A cat.", done=True))
    )
    picture = [ChatTurn(MessageRole.USER, "What is this?", images=(b"\x89PNG-bytes",))]

    await OllamaLLM(OllamaHttpClient(BASE_URL), FakeUsageRecorder()).complete(picture, OPTIONS)

    message = json.loads(route.calls[0].request.content)["messages"][0]
    assert message == {"role": "user", "content": "What is this?", "images": ["iVBORy1ieXRlcw=="]}

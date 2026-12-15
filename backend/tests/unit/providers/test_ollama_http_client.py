"""OllamaHttpClient: talks HTTP, but callers only ever see domain errors."""

import httpx
import pytest
import respx

from app.core.errors import OllamaTimeout, OllamaUnavailable
from app.providers.ollama.http_client import OllamaHttpClient

BASE_URL = "http://ollama.test"


@respx.mock
async def test_is_reachable_when_tags_endpoint_answers() -> None:
    respx.get(f"{BASE_URL}/api/tags").mock(return_value=httpx.Response(200, json={"models": []}))
    client = OllamaHttpClient(BASE_URL)

    assert await client.is_reachable() is True
    await client.aclose()


@respx.mock
async def test_is_not_reachable_when_connection_fails() -> None:
    respx.get(f"{BASE_URL}/api/tags").mock(side_effect=httpx.ConnectError("refused"))
    client = OllamaHttpClient(BASE_URL)

    assert await client.is_reachable() is False
    await client.aclose()


@respx.mock
async def test_get_json_raises_ollama_unavailable_instead_of_httpx_error() -> None:
    respx.get(f"{BASE_URL}/api/tags").mock(side_effect=httpx.ConnectError("refused"))
    client = OllamaHttpClient(BASE_URL)

    with pytest.raises(OllamaUnavailable):
        await client.get_json("/api/tags")
    await client.aclose()


@respx.mock
async def test_get_json_raises_ollama_unavailable_on_server_error() -> None:
    respx.get(f"{BASE_URL}/api/tags").mock(return_value=httpx.Response(500))
    client = OllamaHttpClient(BASE_URL)

    with pytest.raises(OllamaUnavailable):
        await client.get_json("/api/tags")
    await client.aclose()


@respx.mock
async def test_a_silent_ollama_is_reported_as_slow_not_as_down() -> None:
    respx.post(f"{BASE_URL}/api/chat").mock(side_effect=httpx.ReadTimeout("no bytes"))
    client = OllamaHttpClient(BASE_URL)

    with pytest.raises(OllamaTimeout, match="took too long"):
        async for _line in client.stream_json_lines("/api/chat", {"model": "qwen3:4b-instruct"}):
            pass
    await client.aclose()


@respx.mock
async def test_a_connect_timeout_means_ollama_is_unavailable() -> None:
    respx.post(f"{BASE_URL}/api/chat").mock(side_effect=httpx.ConnectTimeout("no route"))
    client = OllamaHttpClient(BASE_URL)

    with pytest.raises(OllamaUnavailable):
        await client.post_json("/api/chat", {"model": "qwen3:4b-instruct"})
    await client.aclose()


@respx.mock
async def test_slow_health_check_counts_as_not_reachable() -> None:
    respx.get(f"{BASE_URL}/api/tags").mock(side_effect=httpx.ReadTimeout("slow"))
    client = OllamaHttpClient(BASE_URL)

    assert await client.is_reachable() is False
    await client.aclose()

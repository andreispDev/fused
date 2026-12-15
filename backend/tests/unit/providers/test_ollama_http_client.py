"""OllamaHttpClient: talks HTTP, but callers only ever see domain errors."""

import httpx
import pytest
import respx

from app.core.errors import OllamaUnavailable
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

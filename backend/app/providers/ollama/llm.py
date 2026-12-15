"""LLM implementation backed by Ollama's /api/chat."""

from collections.abc import AsyncIterator
from typing import Any

from app.core.constants import OLLAMA_CHAT_PATH
from app.core.errors import OllamaError
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.ollama.http_client import OllamaHttpClient


def build_chat_payload(
    messages: list[ChatTurn], options: GenerationOptions, *, stream: bool
) -> dict[str, Any]:
    """The JSON body Ollama's /api/chat expects."""
    payload: dict[str, Any] = {
        "model": options.model,
        "messages": [{"role": turn.role.value, "content": turn.content} for turn in messages],
        "stream": stream,
        "keep_alive": options.keep_alive,
        "options": {"temperature": options.temperature, "num_ctx": options.num_ctx},
    }
    if options.json_mode:
        payload["format"] = "json"
    return payload


def _content_of(chunk: dict[str, Any]) -> str:
    if "error" in chunk:
        raise OllamaError(f"Ollama returned an error: {chunk['error']}")
    return str(chunk.get("message", {}).get("content", ""))


class OllamaLLM:
    """Implements the LLM protocol."""

    def __init__(self, http: OllamaHttpClient) -> None:
        self._http = http

    async def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]:
        """Yield the answer piece by piece."""
        payload = build_chat_payload(messages, options, stream=True)
        async for chunk in self._http.stream_json_lines(OLLAMA_CHAT_PATH, payload):
            token = _content_of(chunk)
            if token:
                yield token
            if chunk.get("done"):
                return

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str:
        """Return the whole answer at once."""
        payload = build_chat_payload(messages, options, stream=False)
        return _content_of(await self._http.post_json(OLLAMA_CHAT_PATH, payload))

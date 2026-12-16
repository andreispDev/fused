"""LLM implementation backed by Ollama's /api/chat."""

import base64
from collections.abc import AsyncIterator
from typing import Any

from app.core.constants import OLLAMA_CHAT_PATH
from app.core.errors import OllamaError
from app.domain.enums import UsageKind
from app.domain.interfaces import UsageRecorder
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.usage import stats_of


def _message(turn: ChatTurn) -> dict[str, Any]:
    message: dict[str, Any] = {"role": turn.role.value, "content": turn.content}
    if turn.images:
        message["images"] = [base64.b64encode(image).decode("ascii") for image in turn.images]
    return message


def build_chat_payload(
    messages: list[ChatTurn], options: GenerationOptions, *, stream: bool
) -> dict[str, Any]:
    """The JSON body Ollama's /api/chat expects."""
    model_options: dict[str, Any] = {"temperature": options.temperature, "num_ctx": options.num_ctx}
    if options.max_tokens is not None:
        model_options["num_predict"] = options.max_tokens
    payload: dict[str, Any] = {
        "model": options.model,
        "messages": [_message(turn) for turn in messages],
        "stream": stream,
        "keep_alive": options.keep_alive,
        # Hybrid thinking models would reason silently for a long time before the first visible
        # word; answers follow ANSWER_STYLE instead. Models without thinking ignore it.
        # Thinking-only builds (the plain `qwen3:4b` tag) can't turn it off: use an -instruct tag.
        "think": False,
        "options": model_options,
    }
    if options.json_mode:
        payload["format"] = "json"
    return payload


def content_of(chunk: dict[str, Any]) -> str:
    """The text of one Ollama chat reply (or stream chunk); OllamaError if it is an error."""
    if "error" in chunk:
        raise OllamaError(f"Ollama returned an error: {chunk['error']}")
    return str(chunk.get("message", {}).get("content", ""))


class OllamaLLM:
    """Implements the LLM protocol."""

    def __init__(self, http: OllamaHttpClient, usage: UsageRecorder) -> None:
        self._http = http
        self._usage = usage

    async def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]:
        """Yield the answer piece by piece."""
        payload = build_chat_payload(messages, options, stream=True)
        async for chunk in self._http.stream_json_lines(OLLAMA_CHAT_PATH, payload):
            token = content_of(chunk)
            if token:
                yield token
            if chunk.get("done"):
                self._usage.record(stats_of(chunk, UsageKind.ANSWER, options.model))
                return

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str:
        """Return the whole answer at once."""
        payload = build_chat_payload(messages, options, stream=False)
        reply = await self._http.post_json(OLLAMA_CHAT_PATH, payload)
        text = content_of(reply)
        self._usage.record(stats_of(reply, UsageKind.HELPER, options.model))
        return text

    async def load(self, options: GenerationOptions) -> None:
        """Ollama loads the model and keeps it for `keep_alive` when it gets no messages."""
        payload: dict[str, Any] = {
            "model": options.model,
            "messages": [],
            "keep_alive": options.keep_alive,
        }
        content_of(await self._http.post_json(OLLAMA_CHAT_PATH, payload))

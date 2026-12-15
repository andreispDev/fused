"""Shared HTTP client for Ollama. The only place that knows about httpx errors."""

import json
from collections.abc import AsyncIterator
from typing import Any

import httpx

from app.core.constants import (
    OLLAMA_CONNECT_TIMEOUT_SECONDS,
    OLLAMA_HEALTH_TIMEOUT_SECONDS,
    OLLAMA_READ_TIMEOUT_SECONDS,
    OLLAMA_TAGS_PATH,
)
from app.core.errors import AppError, ModelNotPulled, OllamaError, OllamaTimeout, OllamaUnavailable

HTTP_NOT_FOUND = 404
DEFAULT_TIMEOUT = httpx.Timeout(OLLAMA_READ_TIMEOUT_SECONDS, connect=OLLAMA_CONNECT_TIMEOUT_SECONDS)


def to_domain_error(exc: httpx.HTTPError) -> AppError:
    """A connected-but-silent Ollama is slow, not down: say so instead of "not running"."""
    if isinstance(exc, httpx.TimeoutException) and not isinstance(exc, httpx.ConnectTimeout):
        return OllamaTimeout()
    return OllamaUnavailable()


def _error_text(response: httpx.Response) -> str:
    try:
        return str(response.json().get("error", response.text))
    except ValueError:
        return response.text


def raise_for_ollama_error(response: httpx.Response, payload: dict[str, Any]) -> None:
    """Turn an Ollama error response into a domain error."""
    if not response.is_error:
        return
    text = _error_text(response)
    if response.status_code == HTTP_NOT_FOUND and "not found" in text:
        raise ModelNotPulled(str(payload.get("model", "")))
    raise OllamaError(f"Ollama returned an error: {text}")


class OllamaHttpClient:
    """Talks to the Ollama REST API and turns network errors into domain errors."""

    def __init__(self, base_url: str, timeout: httpx.Timeout = DEFAULT_TIMEOUT) -> None:
        self._client = httpx.AsyncClient(base_url=base_url, timeout=timeout)

    async def get_json(self, path: str, timeout_seconds: float | None = None) -> dict[str, Any]:
        """GET a path and return its JSON body."""
        timeout = timeout_seconds if timeout_seconds is not None else self._client.timeout
        try:
            response = await self._client.get(path, timeout=timeout)
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise to_domain_error(exc) from exc
        body: dict[str, Any] = response.json()
        return body

    async def post_json(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        """POST JSON and return the JSON body."""
        try:
            response = await self._client.post(path, json=payload)
        except httpx.HTTPError as exc:
            raise to_domain_error(exc) from exc
        raise_for_ollama_error(response, payload)
        body: dict[str, Any] = response.json()
        return body

    async def stream_json_lines(
        self, path: str, payload: dict[str, Any]
    ) -> AsyncIterator[dict[str, Any]]:
        """POST JSON and yield each line of the NDJSON response as it arrives."""
        try:
            async with self._client.stream("POST", path, json=payload) as response:
                if response.is_error:
                    await response.aread()
                    raise_for_ollama_error(response, payload)
                async for line in response.aiter_lines():
                    if line.strip():
                        yield json.loads(line)
        except httpx.HTTPError as exc:
            raise to_domain_error(exc) from exc

    async def is_reachable(self) -> bool:
        """True when Ollama answers the model-list endpoint quickly."""
        try:
            await self.get_json(OLLAMA_TAGS_PATH, timeout_seconds=OLLAMA_HEALTH_TIMEOUT_SECONDS)
        except (OllamaUnavailable, OllamaTimeout):
            return False
        return True

    async def aclose(self) -> None:
        """Close open connections on shutdown."""
        await self._client.aclose()

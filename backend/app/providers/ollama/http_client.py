"""Shared HTTP client for Ollama. The only place that knows about httpx errors."""

from typing import Any

import httpx

from app.core.constants import (
    OLLAMA_HEALTH_TIMEOUT_SECONDS,
    OLLAMA_TAGS_PATH,
    OLLAMA_TIMEOUT_SECONDS,
)
from app.core.errors import OllamaUnavailable


class OllamaHttpClient:
    """Talks to the Ollama REST API and turns network errors into OllamaUnavailable."""

    def __init__(self, base_url: str, timeout_seconds: float = OLLAMA_TIMEOUT_SECONDS) -> None:
        self._client = httpx.AsyncClient(base_url=base_url, timeout=timeout_seconds)

    async def get_json(self, path: str, timeout_seconds: float | None = None) -> dict[str, Any]:
        """GET a path and return its JSON body."""
        timeout = timeout_seconds if timeout_seconds is not None else self._client.timeout
        try:
            response = await self._client.get(path, timeout=timeout)
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise OllamaUnavailable() from exc
        body: dict[str, Any] = response.json()
        return body

    async def is_reachable(self) -> bool:
        """True when Ollama answers the model-list endpoint quickly."""
        try:
            await self.get_json(OLLAMA_TAGS_PATH, timeout_seconds=OLLAMA_HEALTH_TIMEOUT_SECONDS)
        except OllamaUnavailable:
            return False
        return True

    async def aclose(self) -> None:
        """Close open connections on shutdown."""
        await self._client.aclose()

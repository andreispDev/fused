"""Sends each request to the local model (Ollama) or, for a Claude model, to Anthropic."""

from collections.abc import AsyncIterator, Callable

from app.core.errors import CloudDisabled
from app.domain.interfaces import LLM
from app.domain.models import ChatTurn, GenerationOptions
from app.schemas.settings import is_cloud_model


class RoutingLLM:
    """Implements LLM. Services never know which provider answers."""

    def __init__(self, local: LLM, cloud: LLM, cloud_allowed: Callable[[], bool]) -> None:
        self._local = local
        self._cloud = cloud
        self._cloud_allowed = cloud_allowed

    def _pick(self, model: str) -> LLM:
        if not is_cloud_model(model):
            return self._local
        if not self._cloud_allowed():
            raise CloudDisabled()
        return self._cloud

    async def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]:
        """Stream from whichever provider serves this model."""
        async for token in self._pick(options.model).stream(messages, options):
            yield token

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str:
        """Complete with whichever provider serves this model."""
        return await self._pick(options.model).complete(messages, options)

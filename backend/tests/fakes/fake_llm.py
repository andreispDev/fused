"""Fake LLM: replays scripted tokens and records every call (implements the LLM protocol)."""

from collections.abc import AsyncIterator, Callable

from app.core.errors import AppError
from app.domain.models import ChatTurn, GenerationOptions


class FakeLLM:
    """Streams `tokens`, then raises `error` if one is given."""

    def __init__(
        self,
        tokens: list[str] | None = None,
        completion: str = "Fake Title",
        error: AppError | None = None,
        complete_with: Callable[[list[ChatTurn]], str] | None = None,
    ) -> None:
        self.tokens = tokens if tokens is not None else ["Hello", " there"]
        self.completion = completion
        self.error = error
        self.complete_with = complete_with  # answers each complete() call from its messages
        self.stream_calls: list[tuple[list[ChatTurn], GenerationOptions]] = []
        self.complete_calls: list[tuple[list[ChatTurn], GenerationOptions]] = []
        self.loaded: list[GenerationOptions] = []

    async def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]:
        """Yield the scripted tokens."""
        self.stream_calls.append((messages, options))
        for token in self.tokens:
            yield token
        if self.error:
            raise self.error

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str:
        """Return the scripted completion."""
        self.complete_calls.append((messages, options))
        return self.complete_with(messages) if self.complete_with else self.completion

    async def load(self, options: GenerationOptions) -> None:
        """Record the preload (also implements ModelLoader); fails like the LLM if `error`."""
        self.loaded.append(options)
        if self.error:
            raise self.error


class FakeCloud(FakeLLM):
    """Implements the cloud provider (LLM + ModelCatalog) for tests."""

    def __init__(self, models: list[str] | None = None) -> None:
        super().__init__(tokens=["From Claude"])
        self.models = models if models is not None else ["claude-test-model"]

    async def list_models(self) -> list[str]:
        """Return the fixed list."""
        return list(self.models)

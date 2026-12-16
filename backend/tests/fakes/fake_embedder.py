"""Fake Embedder: a tiny deterministic vector per text (implements the Embedder protocol)."""

from app.core.errors import AppError


class FakeEmbedder:
    """Vector = [text length, 1.0]; raises `error` instead if one is given."""

    def __init__(self, error: AppError | None = None) -> None:
        self.error = error
        self.calls: list[list[str]] = []
        self.models: list[str] = []

    async def embed(self, texts: list[str], model: str) -> list[list[float]]:
        """One vector per text."""
        self.calls.append(texts)
        self.models.append(model)
        if self.error:
            raise self.error
        return [[float(len(text)), 1.0] for text in texts]

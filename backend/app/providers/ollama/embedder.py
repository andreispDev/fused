"""Embedder backed by Ollama's /api/embed (the model is a setting, nomic-embed-text by default)."""

from app.core.constants import EMBED_BATCH_SIZE, OLLAMA_EMBED_PATH
from app.core.errors import OllamaError
from app.providers.ollama.http_client import OllamaHttpClient


class OllamaEmbedder:
    """Implements the Embedder protocol. Sends texts in batches to keep requests small."""

    def __init__(self, http: OllamaHttpClient) -> None:
        self._http = http

    async def embed(self, texts: list[str], model: str) -> list[list[float]]:
        """One vector per text, in the same order."""
        vectors: list[list[float]] = []
        for start in range(0, len(texts), EMBED_BATCH_SIZE):
            batch = texts[start : start + EMBED_BATCH_SIZE]
            vectors.extend(await self._embed_batch(batch, model))
        return vectors

    async def _embed_batch(self, batch: list[str], model: str) -> list[list[float]]:
        body = await self._http.post_json(OLLAMA_EMBED_PATH, {"model": model, "input": batch})
        embeddings = body.get("embeddings")
        if not isinstance(embeddings, list) or len(embeddings) != len(batch):
            raise OllamaError("Ollama returned an unexpected embedding response.")
        return [[float(value) for value in vector] for vector in embeddings]

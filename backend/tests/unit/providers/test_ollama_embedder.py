"""OllamaEmbedder against a mocked Ollama (respx)."""

import json

import httpx
import pytest
import respx

from app.core.constants import EMBED_BATCH_SIZE
from app.core.errors import ModelNotPulled
from app.providers.ollama.embedder import OllamaEmbedder
from app.providers.ollama.http_client import OllamaHttpClient

BASE_URL = "http://ollama.test"
EMBED_URL = f"{BASE_URL}/api/embed"


def fake_embed(request: httpx.Request) -> httpx.Response:
    texts = json.loads(request.content)["input"]
    return httpx.Response(200, json={"embeddings": [[float(len(t)), 1.0] for t in texts]})


@respx.mock
async def test_embeds_in_batches_and_keeps_the_order() -> None:
    route = respx.post(EMBED_URL).mock(side_effect=fake_embed)
    texts = ["x" * i for i in range(EMBED_BATCH_SIZE + 3)]

    vectors = await OllamaEmbedder(OllamaHttpClient(BASE_URL)).embed(texts, "nomic-embed-text")

    assert [v[0] for v in vectors] == [float(i) for i in range(len(texts))]
    assert route.call_count == 2
    assert json.loads(route.calls[0].request.content)["model"] == "nomic-embed-text"


@respx.mock
async def test_missing_embedding_model_says_how_to_pull_it() -> None:
    error = {"error": 'model "nomic-embed-text" not found, try pulling it first'}
    respx.post(EMBED_URL).mock(return_value=httpx.Response(404, json=error))

    with pytest.raises(ModelNotPulled, match="ollama pull nomic-embed-text"):
        await OllamaEmbedder(OllamaHttpClient(BASE_URL)).embed(["hi"], "nomic-embed-text")

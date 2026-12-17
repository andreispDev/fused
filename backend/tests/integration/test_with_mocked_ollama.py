"""The whole app with the REAL Ollama providers; only Ollama's HTTP API is mocked (respx).

The other integration tests swap the providers for fakes. These check that the real
adapters, services and routes work together: request shapes, streaming and error mapping.
"""

import json
import tempfile
from collections.abc import Iterator
from pathlib import Path

import httpx
import pytest
import respx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import EnvConfig
from app.core.container import Providers, get_container, wire_services
from app.providers.crypto.aes_crypto import AesGcmCrypto
from app.providers.ollama.embedder import OllamaEmbedder
from app.providers.ollama.grammar_checker import OllamaGrammarChecker
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.llm import OllamaLLM
from app.providers.ollama.models import OllamaModelCatalog
from tests.conftest import LOCAL_URL, make_sessions
from tests.fakes.fake_dashboard import FakeModelRuntime, FakeSystemMonitor, FakeUsageRecorder
from tests.fakes.fake_fact_index import FakeFactIndex
from tests.fakes.fake_language_detector import FakeLanguageDetector
from tests.fakes.fake_llm import FakeCloud
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.sse_helpers import parse_sse

OLLAMA = "http://ollama.test"
CHAT_URL = f"{OLLAMA}/api/chat"


def ndjson(*texts: str) -> str:
    chunks = [{"message": {"content": text}, "done": False} for text in texts]
    chunks.append({"message": {"content": ""}, "done": True})
    return "\n".join(json.dumps(chunk) for chunk in chunks) + "\n"


def reply(content: str) -> httpx.Response:
    """A non-streamed /api/chat reply (titles, grammar)."""
    return httpx.Response(200, json={"message": {"content": content}, "done": True})


@pytest.fixture
def ollama() -> Iterator[respx.MockRouter]:
    """Ollama's HTTP API, mocked; the test client's own calls to the app pass through."""
    with respx.mock(assert_all_called=False) as router:
        router.route(host="localhost").pass_through()
        yield router


@pytest.fixture
def client(app: FastAPI, ollama: respx.MockRouter) -> TestClient:
    """The app wired like build_container, but against the mocked Ollama URL."""
    http, usage = OllamaHttpClient(OLLAMA), FakeUsageRecorder()
    llm = OllamaLLM(http, usage)
    providers = Providers(
        llm=llm,
        loader=llm,
        models=OllamaModelCatalog(http),
        ollama_probe=http,
        embedder=OllamaEmbedder(http),
        store=FakeVectorStore(),
        facts=FakeFactIndex(),
        detector=FakeLanguageDetector(),
        grammar=OllamaGrammarChecker(http, usage),
        runtime=FakeModelRuntime(),
        system=FakeSystemMonitor(),
        crypto=AesGcmCrypto(),
        make_cloud=lambda _key: FakeCloud(),
    )
    cfg = EnvConfig(data_dir=Path(tempfile.mkdtemp()), ollama_base_url=OLLAMA)
    container = wire_services(make_sessions(), providers, cfg)
    app.dependency_overrides[get_container] = lambda: container
    return TestClient(app, base_url=LOCAL_URL)


def ask(client: TestClient, message: str) -> list[tuple[str, dict[str, object]]]:
    chat_id = client.post("/api/conversations", json={}).json()["id"]
    body = {"conversation_id": chat_id, "message": message}
    return parse_sse(client.post("/api/chat", json=body).text)


def test_answer_streams_from_ollama_with_the_settings_model(
    client: TestClient, ollama: respx.MockRouter
) -> None:
    def chat(request: httpx.Request) -> httpx.Response:
        payload = json.loads(request.content)
        if payload["stream"]:
            return httpx.Response(200, text=ndjson("## 🧭 Quick Answer", "\nAn API is a menu."))
        return reply("APIs Explained")  # the automatic chat title

    route = ollama.post(CHAT_URL).mock(side_effect=chat)

    events = ask(client, "What is an API?")

    assert [kind for kind, _ in events] == ["token", "token", "done"]
    assert events[-1][1]["title"] == "APIs Explained"
    streamed = json.loads(route.calls[0].request.content)
    assert streamed["model"] == "qwen3:4b-instruct"
    assert streamed["messages"][0]["role"] == "system"
    assert "Quick Answer" in streamed["messages"][0]["content"]


def test_ollama_down_becomes_an_error_event_not_a_crash(
    client: TestClient, ollama: respx.MockRouter
) -> None:
    ollama.post(CHAT_URL).mock(side_effect=httpx.ConnectError("refused"))

    events = ask(client, "Hello there")

    assert events[-1][0] == "error"
    assert events[-1][1]["error"] == "ollama_unavailable"


def test_a_missing_model_tells_the_user_how_to_pull_it(
    client: TestClient, ollama: respx.MockRouter
) -> None:
    not_found = httpx.Response(404, json={"error": "model 'qwen3:4b-instruct' not found"})
    ollama.post(CHAT_URL).mock(return_value=not_found)

    events = ask(client, "Hello there")

    assert events[-1][0] == "error"
    assert "ollama pull qwen3:4b-instruct" in str(events[-1][1]["message"])


def test_grammar_check_parses_the_models_json_and_places_the_fix(
    client: TestClient, ollama: respx.MockRouter
) -> None:
    fix = {
        "corrected": "She went to school yesterday.",
        "issues": [{"original": "she go", "suggestion": "She went", "reason": "Use went."}],
    }
    ollama.post(CHAT_URL).mock(return_value=reply(json.dumps(fix)))

    result = client.post("/api/grammar/check", json={"text": "she go to school yesterday"})

    issues = result.json()["issues"]
    assert issues[0]["original"] == "she go" and issues[0]["start"] == 0
    assert issues[0]["suggestion"] == "She went"


def test_health_reports_ollama_down(client: TestClient, ollama: respx.MockRouter) -> None:
    ollama.get(f"{OLLAMA}/api/version").mock(side_effect=httpx.ConnectError("refused"))
    ollama.get(f"{OLLAMA}/api/tags").mock(side_effect=httpx.ConnectError("refused"))

    assert client.get("/api/health").json()["ollama"] is False

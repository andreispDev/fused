"""Conversations, chat (SSE), settings and models routes, with the fake container."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.errors import OllamaUnavailable
from tests.fakes.fake_llm import FakeLLM
from tests.sse_helpers import parse_sse

ClientFactory = Callable[..., TestClient]


def test_conversation_crud(make_client: ClientFactory) -> None:
    client = make_client()

    created = client.post("/api/conversations", json={}).json()
    assert created["title"] == "New chat"
    assert [c["id"] for c in client.get("/api/conversations").json()] == [created["id"]]
    assert client.get(f"/api/conversations/{created['id']}").json()["messages"] == []

    assert client.delete(f"/api/conversations/{created['id']}").status_code == 204
    assert client.get(f"/api/conversations/{created['id']}").status_code == 404


def test_chat_streams_sse_events_and_saves_history(make_client: ClientFactory) -> None:
    client = make_client(llm=FakeLLM(tokens=["## 🧭 Quick Answer", "\nHi"], completion="Hello"))
    conversation_id = client.post("/api/conversations", json={}).json()["id"]

    response = client.post("/api/chat", json={"conversation_id": conversation_id, "message": "Hi"})

    assert response.headers["content-type"].startswith("text/event-stream")
    events = parse_sse(response.text)
    assert [kind for kind, _ in events] == ["token", "token", "done"]
    assert events[-1][1]["title"] == "Hello"
    messages = client.get(f"/api/conversations/{conversation_id}").json()["messages"]
    assert [m["role"] for m in messages] == ["user", "assistant"]
    assert messages[1]["content"] == "## 🧭 Quick Answer\nHi"


def test_chat_reports_ollama_down_as_an_error_event(make_client: ClientFactory) -> None:
    client = make_client(llm=FakeLLM(tokens=[], error=OllamaUnavailable()))
    conversation_id = client.post("/api/conversations", json={}).json()["id"]

    response = client.post("/api/chat", json={"conversation_id": conversation_id, "message": "Hi"})

    [(kind, data)] = parse_sse(response.text)
    assert (kind, data["error"]) == ("error", "ollama_unavailable")


def test_chat_with_unknown_conversation_is_404(make_client: ClientFactory) -> None:
    response = make_client().post("/api/chat", json={"conversation_id": "nope", "message": "Hi"})

    assert response.status_code == 404
    assert response.json()["error"] == "conversation_not_found"


def test_empty_message_is_rejected(make_client: ClientFactory) -> None:
    response = make_client().post("/api/chat", json={"conversation_id": "x", "message": ""})

    assert response.status_code == 422


def test_settings_get_and_partial_put(make_client: ClientFactory) -> None:
    client = make_client()

    assert client.get("/api/settings").json()["model"]["chat_model"] == "qwen3:4b-instruct"
    updated = client.put("/api/settings", json={"model": {"chat_model": "phi3:3.8b"}}).json()
    assert updated["model"]["chat_model"] == "phi3:3.8b"
    assert updated["learning"]["level"] == "simple"


def test_invalid_settings_return_422_with_a_clear_message(make_client: ClientFactory) -> None:
    response = make_client().put("/api/settings", json={"model": {"general_temperature": 5}})

    assert response.status_code == 422
    assert "general_temperature" in response.json()["message"]


def test_models_lists_installed_models(make_client: ClientFactory) -> None:
    assert make_client().get("/api/models").json() == {
        "models": ["qwen3:4b-instruct", "phi3:3.8b"],
        "cloud_error": None,
    }

"""GET /api/dashboard/usage and /system with fake providers."""

from collections.abc import Callable

from fastapi.testclient import TestClient

Client = Callable[..., TestClient]


def test_usage_counts_chats_and_questions(make_client: Client) -> None:
    client = make_client()
    chat = client.post("/api/conversations", json={}).json()["id"]
    client.post("/api/folders", json={"name": "School"})
    client.post("/api/chat", json={"conversation_id": chat, "message": "Hi"})

    body = client.get("/api/dashboard/usage").json()

    assert (body["conversations"], body["folders"], body["files"]) == (1, 1, 0)
    assert (body["questions"], body["answers"]) == (1, 1)
    assert len(body["questions_per_day"]) == 14
    assert body["questions_per_day"][-1]["count"] == 1


def test_system_shows_load_and_ollama_models(make_client: Client) -> None:
    body = make_client().get("/api/dashboard/system").json()

    assert body["cpu_percent"] == 12.5
    assert body["ollama"]["reachable"] is True
    assert [m["name"] for m in body["ollama"]["loaded"]] == ["qwen3:4b-instruct"]


def test_system_without_ollama_still_answers(make_client: Client) -> None:
    body = make_client(ollama_up=False).get("/api/dashboard/system").json()

    assert body["ollama"] == {"reachable": False, "installed": [], "loaded": []}
    assert body["memory_total"] > 0

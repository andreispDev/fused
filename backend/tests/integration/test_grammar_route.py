"""POST /api/grammar/check through the real app (fake detector and checker by default)."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.constants import MAX_CHAT_MESSAGE_CHARS

ClientFactory = Callable[..., TestClient]


def test_check_returns_the_response_shape(make_client: ClientFactory) -> None:
    client = make_client()

    response = client.post("/api/grammar/check", json={"text": "she go to school yesterday"})

    assert response.status_code == 200
    assert response.json() == {"enabled": True, "language": "en", "corrected": "", "issues": []}


def test_too_long_text_is_rejected(make_client: ClientFactory) -> None:
    client = make_client()
    text = "a" * (MAX_CHAT_MESSAGE_CHARS + 1)

    assert client.post("/api/grammar/check", json={"text": text}).status_code == 422


def test_grammar_settings_have_defaults(make_client: ClientFactory) -> None:
    grammar = make_client().get("/api/settings").json()["grammar"]
    assert grammar == {
        "enabled": True,
        "delay_ms": 600,
        "strictness": "basic",
        "english_variant": "us",
        "check_mode": "typing",
        "tone": "off",
        "explain": True,
        "check_answers": False,
        "dictionary": [],
    }


def test_rewrite_route_returns_the_shape(make_client: ClientFactory) -> None:
    response = make_client().post("/api/grammar/rewrite", json={"text": "she go to school"})

    assert response.status_code == 200
    assert response.json() == {"enabled": True, "rewrites": []}  # the fake LLM's reply isn't JSON


def test_explain_route_returns_one_reason_per_change(make_client: ClientFactory) -> None:
    client = make_client()

    response = client.post(
        "/api/grammar/explain",
        json={"corrected": "I went.", "changes": [{"original": "i go", "suggestion": "I went"}]},
    )

    assert response.status_code == 200
    assert len(response.json()["reasons"]) == 1


def test_explain_needs_at_least_one_change(make_client: ClientFactory) -> None:
    response = make_client().post("/api/grammar/explain", json={"corrected": "Hi.", "changes": []})

    assert response.status_code == 422

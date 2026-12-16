"""The PIN lock: on, locked, unlock, wrong PINs, change and off."""

from collections.abc import Callable

from fastapi.testclient import TestClient
from sqlmodel import select

from app.db.engine import SessionFactory
from app.db.tables import ConversationRow, MessageRow
from tests.conftest import make_sessions

Client = Callable[..., TestClient]
PIN, OTHER_PIN = "2468", "13579"


def locked_client(make_client: Client) -> TestClient:
    client = make_client()
    assert client.post("/api/lock/enable", json={"pin": PIN}).status_code == 204
    assert client.post("/api/lock/lock").status_code == 204
    return client


def test_lock_is_off_by_default(make_client: Client) -> None:
    assert make_client().get("/api/lock").json() == {"enabled": False, "locked": False}


def test_locked_app_refuses_requests_until_unlocked(make_client: Client) -> None:
    client = locked_client(make_client)

    refused = client.get("/api/conversations")
    assert refused.status_code == 423 and refused.json()["error"] == "app_locked"
    assert client.get("/api/health").status_code == 200  # still reachable

    assert client.post("/api/lock/unlock", json={"pin": PIN}).status_code == 204
    assert client.get("/api/conversations").status_code == 200
    assert client.get("/api/lock").json() == {"enabled": True, "locked": False}


def test_wrong_pins_pause_after_five_tries(make_client: Client) -> None:
    client = locked_client(make_client)

    codes = [client.post("/api/lock/unlock", json={"pin": "0000"}).status_code for _ in range(6)]

    assert codes == [401, 401, 401, 401, 401, 429]


def test_pin_must_be_4_to_12_digits(make_client: Client) -> None:
    client = make_client()

    for pin in ("123", "abcd", "1234567890123"):
        assert client.post("/api/lock/enable", json={"pin": pin}).status_code == 422


def test_change_pin_then_turn_off(make_client: Client) -> None:
    client = locked_client(make_client)
    client.post("/api/lock/unlock", json={"pin": PIN})

    change = {"old_pin": PIN, "new_pin": OTHER_PIN}
    assert client.post("/api/lock/change", json=change).status_code == 204
    assert client.post("/api/lock/disable", json={"pin": PIN}).status_code == 401
    assert client.post("/api/lock/disable", json={"pin": OTHER_PIN}).status_code == 204
    assert client.get("/api/lock").json() == {"enabled": False, "locked": False}


def stored_texts(sessions: SessionFactory) -> list[str]:
    """Titles and message texts exactly as they sit in the database."""
    with sessions() as session:
        titles = [row.title for row in session.exec(select(ConversationRow)).all()]
        contents = [row.content for row in session.exec(select(MessageRow)).all()]
    return titles + contents


def test_chats_are_encrypted_on_disk_while_locked(make_client: Client) -> None:
    sessions = make_sessions()
    client = make_client(sessions=sessions)
    chat = client.post("/api/conversations", json={"title": "Secret plans"}).json()["id"]
    client.post("/api/chat", json={"conversation_id": chat, "message": "my bank is X"})

    client.post("/api/lock/enable", json={"pin": PIN})
    assert all(text.startswith("enc:v1:") for text in stored_texts(sessions))
    assert client.get(f"/api/conversations/{chat}").json()["title"] == "Secret plans"

    client.post("/api/lock/disable", json={"pin": PIN})
    assert "Secret plans" in stored_texts(sessions)
    messages = client.get(f"/api/conversations/{chat}").json()["messages"]
    assert messages[0]["content"] == "my bank is X"


def test_forgot_pin_reset_deletes_chats_and_turns_the_lock_off(make_client: Client) -> None:
    client = make_client()
    client.post("/api/conversations", json={"title": "Old"})
    client.post("/api/lock/enable", json={"pin": PIN})
    client.post("/api/lock/lock")

    assert client.post("/api/lock/reset").status_code == 204

    assert client.get("/api/lock").json() == {"enabled": False, "locked": False}
    assert client.get("/api/conversations").json() == []

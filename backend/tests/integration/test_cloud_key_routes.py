"""/api/cloud-key: the key is saved, never returned in full, and encrypted with the lock."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.constants import ANTHROPIC_KEY_NAME, ENCRYPTED_PREFIX, SECRET_KEY_PREFIX
from app.db.engine import SessionFactory
from app.db.tables import SettingRow

ClientFactory = Callable[..., TestClient]

KEY = "sk-ant-api03-" + "x" * 30 + "WXYZ"


def stored(sessions: SessionFactory) -> str:
    with sessions() as session:
        row = session.get(SettingRow, SECRET_KEY_PREFIX + ANTHROPIC_KEY_NAME)
        assert row is not None
        return row.value


def test_no_key_at_first(make_client: ClientFactory) -> None:
    assert make_client().get("/api/cloud-key").json() == {"saved": False, "ending": None}


def test_saved_key_shows_only_its_last_characters(make_client: ClientFactory) -> None:
    client = make_client()

    saved = client.put("/api/cloud-key", json={"api_key": f"  {KEY} "}).json()

    assert saved == {"saved": True, "ending": "WXYZ"}
    assert KEY not in client.get("/api/cloud-key").text
    assert KEY not in client.get("/api/settings").text


def test_key_can_be_removed(make_client: ClientFactory) -> None:
    client = make_client()
    client.put("/api/cloud-key", json={"api_key": KEY})

    assert client.delete("/api/cloud-key").json() == {"saved": False, "ending": None}


def test_a_short_key_is_refused(make_client: ClientFactory) -> None:
    assert make_client().put("/api/cloud-key", json={"api_key": "abc"}).status_code == 422


def test_key_is_encrypted_when_the_lock_turns_on(
    make_client: ClientFactory, sessions: SessionFactory
) -> None:
    client = make_client(sessions=sessions)
    client.put("/api/cloud-key", json={"api_key": KEY})
    assert stored(sessions) == KEY

    assert client.post("/api/lock/enable", json={"pin": "123456"}).status_code == 204

    assert stored(sessions).startswith(ENCRYPTED_PREFIX)
    assert client.get("/api/cloud-key").json()["ending"] == "WXYZ"

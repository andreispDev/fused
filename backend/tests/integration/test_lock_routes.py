"""The PIN lock: on, locked, unlock, wrong PINs, change and off."""

from collections.abc import Callable

from fastapi.testclient import TestClient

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

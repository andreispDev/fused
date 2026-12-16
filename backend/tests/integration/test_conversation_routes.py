"""Rename, pin and folders for conversations."""

from collections.abc import Callable

from fastapi.testclient import TestClient

Client = Callable[..., TestClient]


def new_chat(client: TestClient) -> str:
    return str(client.post("/api/conversations", json={}).json()["id"])


def test_rename_and_pin_keep_the_list_order(make_client: Client) -> None:
    client = make_client()
    first, second = new_chat(client), new_chat(client)

    renamed = client.patch(f"/api/conversations/{first}", json={"title": "  Math notes "}).json()
    client.patch(f"/api/conversations/{first}", json={"pinned": True})

    assert renamed["title"] == "Math notes"
    listed = client.get("/api/conversations").json()
    assert [c["id"] for c in listed] == [second, first]
    assert listed[1]["pinned"] is True and listed[1]["title"] == "Math notes"


def test_blank_title_is_refused(make_client: Client) -> None:
    client = make_client()
    chat = new_chat(client)

    response = client.patch(f"/api/conversations/{chat}", json={"title": "   "})

    assert response.status_code == 422
    assert response.json()["error"] == "invalid_request"


def test_move_into_and_out_of_a_folder(make_client: Client) -> None:
    client = make_client()
    chat = new_chat(client)
    folder = client.post("/api/folders", json={"name": "School"}).json()

    moved = client.patch(f"/api/conversations/{chat}", json={"folder_id": folder["id"]}).json()
    pinned = client.patch(f"/api/conversations/{chat}", json={"pinned": True}).json()
    out = client.patch(f"/api/conversations/{chat}", json={"folder_id": None}).json()

    assert moved["folder_id"] == folder["id"]
    assert pinned["folder_id"] == folder["id"]  # not sent = unchanged
    assert out["folder_id"] is None


def test_unknown_folder_is_refused(make_client: Client) -> None:
    client = make_client()
    chat = new_chat(client)

    response = client.patch(f"/api/conversations/{chat}", json={"folder_id": "nope"})

    assert response.status_code == 404
    assert response.json()["error"] == "folder_not_found"


def test_rename_and_delete_a_folder_keeps_its_chats(make_client: Client) -> None:
    client = make_client()
    chat = new_chat(client)
    folder_id = client.post("/api/folders", json={"name": "Work"}).json()["id"]
    client.patch(f"/api/conversations/{chat}", json={"folder_id": folder_id})

    renamed = client.patch(f"/api/folders/{folder_id}", json={"name": "Job"}).json()
    assert client.delete(f"/api/folders/{folder_id}").status_code == 204

    assert renamed["name"] == "Job"
    assert client.get("/api/folders").json() == []
    assert client.get(f"/api/conversations/{chat}").json()["folder_id"] is None


def test_unknown_conversation_is_404(make_client: Client) -> None:
    client = make_client()

    response = client.patch("/api/conversations/nope", json={"pinned": True})

    assert response.status_code == 404

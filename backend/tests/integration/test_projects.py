"""Projects: a folder's instructions and default role shape the chats inside it."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]


def project(client: TestClient, instructions: str, role_id: str | None = None) -> str:
    folder_id: str = client.post("/api/folders", json={"name": "Friends"}).json()["id"]
    body = {"instructions": instructions, "default_role_id": role_id}
    saved = client.put(f"/api/folders/{folder_id}/project", json=body).json()
    assert (saved["instructions"], saved["default_role_id"]) == (instructions, role_id)
    return folder_id


def test_a_new_chat_in_a_project_starts_with_its_default_role(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id = project(client, "Letters for work.", "writer")

    chat = client.post("/api/conversations", json={"folder_id": folder_id}).json()

    assert (chat["folder_id"], chat["role_id"]) == (folder_id, "writer")


def test_the_project_instructions_reach_every_chat_in_it(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Hi"], completion="Title")
    client = make_client(llm=llm)
    folder_id = project(client, "Notes about my basketball friends.")
    inside = client.post("/api/conversations", json={"folder_id": folder_id}).json()["id"]
    outside = client.post("/api/conversations", json={}).json()["id"]

    for chat_id in (inside, outside):
        client.post("/api/chat", json={"conversation_id": chat_id, "message": "Hello"})

    prompts = [call[0][0].content for call in llm.stream_calls]
    assert "Notes about my basketball friends." in prompts[0]
    assert "Notes about my basketball friends." not in prompts[1]


def test_a_project_refuses_an_unknown_default_role(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id = client.post("/api/folders", json={"name": "Work"}).json()["id"]

    body = {"instructions": "", "default_role_id": "missing"}
    response = client.put(f"/api/folders/{folder_id}/project", json=body)

    assert response.status_code == 404

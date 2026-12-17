"""Project files: shared with every Reader chat of the project, nowhere else."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.constants import READER_NEEDS_FILES_MESSAGE
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.sse_helpers import parse_sse

ClientFactory = Callable[..., TestClient]
NOTES = b"Chlorophyll absorbs sunlight. Plants release oxygen."


def project_with_file(client: TestClient) -> tuple[str, str]:
    """A project sharing NOTES (indexed before the upload returns): (folder id, file id)."""
    folder_id: str = client.post("/api/folders", json={"name": "Biology"}).json()["id"]
    response = client.post(
        f"/api/folders/{folder_id}/files", files={"file": ("notes.txt", NOTES, "text/plain")}
    )
    assert response.status_code == 201
    file_id: str = response.json()["file_id"]
    return folder_id, file_id


def chat(client: TestClient, folder_id: str | None, role_id: str) -> str:
    chat_id: str = client.post("/api/conversations", json={"folder_id": folder_id}).json()["id"]
    client.patch(f"/api/conversations/{chat_id}", json={"role_id": role_id})
    return chat_id


def ask(client: TestClient, chat_id: str) -> list[tuple[str, dict[str, object]]]:
    body = {"conversation_id": chat_id, "message": "What does chlorophyll do?"}
    return parse_sse(client.post("/api/chat", json=body).text)


def test_a_reader_chat_answers_from_the_projects_files(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["It absorbs sunlight."], completion="Title")
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.8]))
    folder_id, _ = project_with_file(client)

    events = ask(client, chat(client, folder_id, "reader"))

    assert [kind for kind, _ in events] == ["token", "sources", "done"]
    assert NOTES.decode() in llm.stream_calls[0][0][-1].content


def test_other_roles_and_other_projects_do_not_see_them(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Hi"], completion="Title")
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.8]))
    folder_id, _ = project_with_file(client)

    ask(client, chat(client, folder_id, "tutor"))
    outside = ask(client, chat(client, None, "reader"))

    assert NOTES.decode() not in llm.stream_calls[0][0][-1].content
    assert outside[0][1]["text"] == READER_NEEDS_FILES_MESSAGE


def test_a_shared_file_can_be_listed_and_removed(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id, file_id = project_with_file(client)
    base = f"/api/folders/{folder_id}/files"

    assert [f["id"] for f in client.get(base).json()] == [file_id]
    again = client.post(base, files={"file": ("copy.txt", NOTES, "text/plain")})
    assert again.status_code == 409  # the project already has it
    assert client.delete(f"{base}/{file_id}").status_code == 204
    assert client.get(base).json() == []


def test_deleting_the_project_deletes_its_files(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id, file_id = project_with_file(client)

    client.delete(f"/api/folders/{folder_id}")

    assert client.get(f"/api/files/{file_id}").status_code == 404

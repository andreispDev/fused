"""Roles: built-in ones, the user's copies, and what a chat's role changes in its answers."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.constants import READER_NEEDS_FILES_MESSAGE
from app.prompts.answer_style import PLAIN_STYLE
from app.prompts.roles import WRITER_NOTE
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.sse_helpers import parse_sse

ClientFactory = Callable[..., TestClient]


def chat_with_role(client: TestClient, role_id: str) -> str:
    chat_id: str = client.post("/api/conversations", json={}).json()["id"]
    response = client.patch(f"/api/conversations/{chat_id}", json={"role_id": role_id})
    assert response.json()["role_id"] == role_id
    return chat_id


def ask(client: TestClient, chat_id: str, message: str) -> list[tuple[str, dict[str, object]]]:
    body = {"conversation_id": chat_id, "message": message}
    return parse_sse(client.post("/api/chat", json=body).text)


def test_the_four_built_in_roles_come_first(make_client: ClientFactory) -> None:
    roles = make_client().get("/api/roles").json()

    assert [(r["id"], r["built_in"]) for r in roles] == [
        ("tutor", True),
        ("reader", True),
        ("writer", True),
        ("reviewer", True),
    ]


def test_a_copied_role_can_be_changed_and_deleted(make_client: ClientFactory) -> None:
    client = make_client()
    body = {"name": "Formal writer", "base": "writer", "instructions": "Always formal."}
    role = client.post("/api/roles", json=body).json()
    chat_id = chat_with_role(client, role["id"])

    changed = client.patch(f"/api/roles/{role['id']}", json={**body, "name": "Very formal"})
    assert changed.json()["name"] == "Very formal"
    assert client.delete(f"/api/roles/{role['id']}").status_code == 204

    chat = client.get(f"/api/conversations/{chat_id}").json()
    assert chat["role_id"] == "writer"  # back to the role it was copied from


def test_built_in_roles_cannot_be_changed(make_client: ClientFactory) -> None:
    client = make_client()

    response = client.patch("/api/roles/tutor", json={"name": "Mine", "base": "tutor"})

    assert response.status_code == 422


def test_an_unknown_role_is_refused(make_client: ClientFactory) -> None:
    client = make_client()
    chat_id = client.post("/api/conversations", json={}).json()["id"]

    response = client.patch(f"/api/conversations/{chat_id}", json={"role_id": "nope"})

    assert response.status_code == 404


def test_a_reader_chat_without_files_says_so_without_the_model(make_client: ClientFactory) -> None:
    llm = FakeLLM()
    client = make_client(llm=llm)
    chat_id = chat_with_role(client, "reader")

    events = ask(client, chat_id, "What is the capital of France?")

    assert events[0] == ("token", {"text": READER_NEEDS_FILES_MESSAGE})
    assert llm.stream_calls == []


def test_a_writer_chat_answers_plainly_with_its_note_and_instructions(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM(tokens=["Dear Sir,"], completion="Title")
    client = make_client(llm=llm)
    body = {"name": "HR letters", "base": "writer", "instructions": "Sign as Ana, HR."}
    role = client.post("/api/roles", json=body).json()
    chat_id = chat_with_role(client, role["id"])

    ask(client, chat_id, "Write a leave request letter")

    system = llm.stream_calls[0][0][0].content
    assert PLAIN_STYLE in system and WRITER_NOTE in system and "Sign as Ana, HR." in system


def test_role_instructions_are_tone_only_in_document_mode(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Plants [p. 1]"], completion="Title")
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.9]))
    body = {"name": "Kind reader", "base": "reader", "instructions": "Be kind."}
    chat_id = chat_with_role(client, client.post("/api/roles", json=body).json()["id"])
    client.post(
        "/api/files/upload",
        data={"conversation_id": chat_id},
        files={"file": ("notes.txt", b"Plants make sugar.", "text/plain")},
    )

    ask(client, chat_id, "What do plants make?")

    system = llm.stream_calls[0][0][0].content
    assert "NOT facts from the document" in system and "Be kind." in system

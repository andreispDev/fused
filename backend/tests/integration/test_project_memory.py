"""Project memory: told in one chat of a project, used in its other chats, and nowhere else."""

import json
from collections.abc import Callable

from fastapi.testclient import TestClient

from app.domain.models import ChatTurn
from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]
FACT = "James Yap is the user's friend and a basketball player."


def project_model(turns: list[ChatTurn]) -> str:
    """Answers the project memory prompt like a model would; other calls get a title."""
    prompt = turns[-1].content
    if "memory of one project" not in prompt:
        return "A Title"
    told = prompt.split("The user just wrote:", 1)[1]
    return json.dumps({"add": [FACT] if "James Yap" in told else [], "remove": []})


def new_chat(client: TestClient, folder_id: str | None) -> str:
    body = {"folder_id": folder_id} if folder_id else {}
    chat_id: str = client.post("/api/conversations", json=body).json()["id"]
    return chat_id


def say(client: TestClient, chat_id: str, message: str) -> None:
    client.post("/api/chat", json={"conversation_id": chat_id, "message": message})


def folder(client: TestClient, name: str) -> str:
    folder_id: str = client.post("/api/folders", json={"name": name}).json()["id"]
    return folder_id


def test_a_fact_told_in_one_chat_is_used_in_another_chat_of_the_project(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM(tokens=["Okay."], complete_with=project_model)
    client = make_client(llm=llm)
    friends, work = folder(client, "Friends"), folder(client, "Work")

    say(client, new_chat(client, friends), "James Yap is my friend. He plays basketball.")
    say(client, new_chat(client, friends), "What can James Yap do?")
    say(client, new_chat(client, work), "What can James Yap do?")
    say(client, new_chat(client, None), "What can James Yap do?")

    prompts = [call[0][0].content for call in llm.stream_calls]
    assert FACT not in prompts[0]  # learned after the first answer
    assert FACT in prompts[1]  # another chat of the same project
    assert FACT not in prompts[2] and FACT not in prompts[3]  # other project, no project
    facts = client.get(f"/api/folders/{friends}/memory").json()
    assert [f["text"] for f in facts] == [FACT]
    assert client.get(f"/api/folders/{work}/memory").json() == []


def test_questions_are_not_sent_to_the_learning_step(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Okay."], complete_with=project_model)
    client = make_client(llm=llm)
    chat_id = new_chat(client, folder(client, "Friends"))

    say(client, chat_id, "What can James Yap do?")

    learning = [c for c in llm.complete_calls if "memory of one project" in c[0][-1].content]
    assert learning == []


def test_facts_can_be_added_edited_pinned_and_forgotten(make_client: ClientFactory) -> None:
    client = make_client()
    friends = folder(client, "Friends")
    base = f"/api/folders/{friends}/memory"

    fact = client.post(base, json={"text": "Ana is a nurse."}).json()
    assert client.post(base, json={"text": "ana is a nurse."}).status_code == 422  # known

    changed = client.patch(
        f"{base}/{fact['id']}", json={"text": "Ana is a doctor.", "pinned": True}
    )
    assert (changed.json()["text"], changed.json()["pinned"]) == ("Ana is a doctor.", True)
    assert client.delete(f"{base}/{fact['id']}").status_code == 204
    assert client.get(base).json() == []


def test_a_fact_of_another_project_cannot_be_changed(make_client: ClientFactory) -> None:
    client = make_client()
    friends, work = folder(client, "Friends"), folder(client, "Work")
    fact = client.post(f"/api/folders/{friends}/memory", json={"text": "Ana is a nurse."}).json()

    response = client.patch(f"/api/folders/{work}/memory/{fact['id']}", json={"pinned": True})

    assert response.status_code == 404


def test_deleting_a_project_forgets_what_it_remembers(make_client: ClientFactory) -> None:
    client = make_client()
    friends = folder(client, "Friends")
    client.post(f"/api/folders/{friends}/memory", json={"text": "Ana is a nurse."})

    assert client.delete(f"/api/folders/{friends}").status_code == 204

    assert client.get(f"/api/folders/{friends}/memory").status_code == 404

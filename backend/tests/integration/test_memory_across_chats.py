"""Memory across chats: "I'm Andrei" in one chat, then "who am I?" in a new chat."""

import json
from collections.abc import Callable

from fastapi.testclient import TestClient

from app.domain.models import ChatTurn
from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]


def memory_model(turns: list[ChatTurn]) -> str:
    """Answers the memory prompt like a model would; every other call gets a title."""
    prompt = turns[-1].content
    if "lasting facts" not in prompt:
        return "A Title"
    facts = json.loads(prompt.split("(JSON):\n", 1)[1].split("\n", 1)[0])
    if "Andrei" in prompt.split("The user just wrote:", 1)[1]:
        facts.append("The user's name is Andrei.")
    return json.dumps({"facts": facts})


def ask(client: TestClient, question: str) -> None:
    conversation = client.post("/api/conversations", json={}).json()
    client.post("/api/chat", json={"conversation_id": conversation["id"], "message": question})


def system_prompt(llm: FakeLLM, call: int) -> str:
    return llm.stream_calls[call][0][0].content


def test_a_new_chat_knows_what_the_user_said_in_another_chat(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Nice to meet you."], complete_with=memory_model)
    client = make_client(llm=llm)

    ask(client, "Hi, I'm Andrei")
    ask(client, "Who am I?")

    assert "Andrei" not in system_prompt(llm, 0)
    assert "The user's name is Andrei." in system_prompt(llm, 1)
    assert client.get("/api/memory").json() == {"facts": ["The user's name is Andrei."]}


def test_ordinary_questions_cost_no_memory_call(make_client: ClientFactory) -> None:
    llm = FakeLLM(complete_with=memory_model)
    client = make_client(llm=llm)

    ask(client, "How do I bake bread?")

    assert not any("lasting facts" in c[0][-1].content for c in llm.complete_calls)


def test_nothing_is_remembered_when_memory_is_off(make_client: ClientFactory) -> None:
    llm = FakeLLM(complete_with=memory_model)
    client = make_client(llm=llm)
    client.put("/api/settings", json={"model": {"remember_me": False}})

    ask(client, "Hi, I'm Andrei")

    assert client.get("/api/memory").json() == {"facts": []}


def test_facts_can_be_forgotten_one_by_one_or_all(make_client: ClientFactory) -> None:
    llm = FakeLLM(complete_with=memory_model)
    client = make_client(llm=llm)
    ask(client, "My name is Andrei")

    assert client.delete("/api/memory/0").json() == {"facts": []}
    ask(client, "My name is Andrei")
    assert client.delete("/api/memory").json() == {"facts": []}

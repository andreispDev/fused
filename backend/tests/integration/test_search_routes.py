"""/api/search: words found in one chat or all chats, encrypted chats included."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]


def chat(client: TestClient, question: str) -> str:
    """A conversation with one question and its answer; returns its id."""
    conversation = client.post("/api/conversations", json={}).json()
    client.post("/api/chat", json={"conversation_id": conversation["id"], "message": question})
    return str(conversation["id"])


def hits(
    client: TestClient, query: str, conversation_id: str | None = None
) -> list[dict[str, str]]:
    params = {"q": query} | ({"conversation_id": conversation_id} if conversation_id else {})
    return client.get("/api/search", params=params).json()["hits"]  # type: ignore[no-any-return]


def test_finds_a_word_in_every_chat(make_client: ClientFactory) -> None:
    client = make_client(llm=FakeLLM(tokens=["An answer."]))
    first = chat(client, "What is photosynthesis?")
    chat(client, "How do volcanoes work?")

    found = hits(client, "PHOTOSYNTHESIS")

    assert [(h["conversation_id"], h["role"]) for h in found] == [(first, "user")]
    assert "photosynthesis" in found[0]["snippet"]


def test_every_word_must_match(make_client: ClientFactory) -> None:
    client = make_client()
    chat(client, "How do volcanoes erupt?")

    assert len(hits(client, "volcanoes erupt")) == 1
    assert hits(client, "volcanoes rain") == []


def test_can_search_only_the_open_chat(make_client: ClientFactory) -> None:
    client = make_client(llm=FakeLLM(tokens=["Plants use light."]))
    first = chat(client, "Tell me about plants")
    second = chat(client, "More about plants please")

    found = hits(client, "plants", conversation_id=second)

    assert {h["conversation_id"] for h in found} == {second}
    assert first not in {h["conversation_id"] for h in found}


def test_encrypted_chats_are_searched_too(make_client: ClientFactory) -> None:
    client = make_client()
    chat(client, "My secret question about gravity")
    assert client.post("/api/lock/enable", json={"pin": "123456"}).status_code == 204

    assert len(hits(client, "gravity")) == 1


def test_a_one_letter_search_is_refused(make_client: ClientFactory) -> None:
    assert make_client().get("/api/search", params={"q": "a"}).status_code == 422

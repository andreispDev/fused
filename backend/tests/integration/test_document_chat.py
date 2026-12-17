"""Document mode through the real routes: upload a file, then chat (fake Ollama and vectors)."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.constants import FILE_FAILED_MESSAGE, NOT_IN_DOCUMENT
from app.core.errors import ModelNotPulled
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.sse_helpers import parse_sse

ClientFactory = Callable[..., TestClient]
NOTES = b"Chlorophyll absorbs sunlight. Plants release oxygen."


def chat_with_file(client: TestClient) -> str:
    """A new chat with NOTES attached (indexing runs before the upload response returns)."""
    chat_id: str = client.post("/api/conversations", json={}).json()["id"]
    client.post(
        "/api/files/upload",
        data={"conversation_id": chat_id},
        files={"file": ("notes.txt", NOTES, "text/plain")},
    )
    return chat_id


def ask(client: TestClient, chat_id: str, question: str) -> list[tuple[str, dict[str, object]]]:
    response = client.post("/api/chat", json={"conversation_id": chat_id, "message": question})
    return parse_sse(response.text)


def test_relevant_question_is_answered_from_the_file_with_sources(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM(tokens=["Chlorophyll absorbs sunlight ", "[p. 1]"])
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.8]))
    chat_id = chat_with_file(client)

    events = ask(client, chat_id, "What does chlorophyll do?")

    assert [kind for kind, _ in events] == ["token", "token", "sources", "done"]
    sources = events[2][1]["sources"]
    assert isinstance(sources, list)
    [source] = sources
    assert isinstance(source, dict)
    assert source["file_id"] and source["file_name"] == "notes.txt"
    shown = {k: source[k] for k in ("page", "chunk_index", "score", "snippet")}
    assert shown == {"page": 1, "chunk_index": 0, "score": 0.8, "snippet": NOTES.decode()}
    assert NOTES.decode() in llm.stream_calls[0][0][-1].content  # the passage reached the prompt
    messages = client.get(f"/api/conversations/{chat_id}").json()["messages"]
    assert [m["mode"] for m in messages] == ["document", "document"]
    assert messages[1]["sources"] == sources  # saved, so they show again after a reload


def test_off_topic_question_gets_the_fixed_refusal_without_the_llm(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM()
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.41]))
    chat_id = chat_with_file(client)

    events = ask(client, chat_id, "Who won the World Cup?")

    assert [kind for kind, _ in events] == ["token", "done"]
    assert events[0][1]["text"] == NOT_IN_DOCUMENT
    assert llm.stream_calls == []
    answer = client.get(f"/api/conversations/{chat_id}").json()["messages"][1]
    assert (answer["content"], answer["mode"], answer["sources"]) == (
        NOT_IN_DOCUMENT,
        "document",
        [],
    )


def test_summarize_reads_the_whole_file_even_if_retrieval_scores_are_low(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM(tokens=["# Plants", " use light [p. 1]"])
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.1]))  # gate would refuse
    chat_id = chat_with_file(client)

    events = ask(client, chat_id, "Summarize this document")

    assert [kind for kind, _ in events] == ["token", "token", "done"]
    assert NOTES.decode() in llm.stream_calls[0][0][-1].content
    answer = client.get(f"/api/conversations/{chat_id}").json()["messages"][1]
    assert (answer["content"], answer["mode"]) == ("# Plants use light [p. 1]", "document")


def test_removing_the_file_goes_back_to_general_answers(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["General answer"])
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.1]))
    chat_id = chat_with_file(client)
    client.delete(f"/api/conversations/{chat_id}/files")

    events = ask(client, chat_id, "Who won the World Cup?")

    assert events[0][1]["text"] == "General answer"
    assert "sources" not in [kind for kind, _ in events]
    messages = client.get(f"/api/conversations/{chat_id}").json()["messages"]
    assert messages[-1]["mode"] == "general"


def test_a_file_that_failed_to_index_blocks_the_chat_with_a_clear_error(
    make_client: ClientFactory,
) -> None:
    client = make_client(embedder=FakeEmbedder(error=ModelNotPulled("nomic-embed-text")))
    chat_id = chat_with_file(client)

    response = client.post("/api/chat", json={"conversation_id": chat_id, "message": "Hi"})

    assert response.status_code == 409
    assert response.json() == {"error": "file_not_ready", "message": FILE_FAILED_MESSAGE}
    assert client.get(f"/api/conversations/{chat_id}").json()["messages"] == []


def add_file(client: TestClient, chat_id: str, name: str, content: bytes) -> str:
    response = client.post(
        "/api/files/upload",
        data={"conversation_id": chat_id},
        files={"file": (name, content, "text/plain")},
    )
    file_id: str = response.json()["file_id"]
    return file_id


def test_a_question_is_searched_in_every_file_and_sources_name_them(
    make_client: ClientFactory,
) -> None:
    llm = FakeLLM(tokens=["Both [p. 1]"])
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.8, 0.7]))
    chat_id = chat_with_file(client)
    add_file(client, chat_id, "more.txt", b"Roots take in water.")

    events = ask(client, chat_id, "What do plants do?")

    sources = dict(events)["sources"]["sources"]
    assert isinstance(sources, list)
    assert [s["file_name"] for s in sources] == ["notes.txt", "more.txt"]
    prompt = llm.stream_calls[0][0][-1].content
    assert "File: notes.txt\n[p. 1]" in prompt and "File: more.txt\n[p. 1]" in prompt


def test_a_quick_action_can_target_one_file(make_client: ClientFactory) -> None:
    llm = FakeLLM(tokens=["Summary"])
    client = make_client(llm=llm, store=FakeVectorStore())
    chat_id = chat_with_file(client)
    other = add_file(client, chat_id, "more.txt", b"Roots take in water.")

    body = {"conversation_id": chat_id, "message": "Summarize this document", "file_id": other}
    client.post("/api/chat", json=body)

    prompt = llm.stream_calls[0][0][-1].content
    assert "Roots take in water." in prompt and "Chlorophyll" not in prompt

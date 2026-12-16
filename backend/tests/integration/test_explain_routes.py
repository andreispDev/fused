"""POST /api/explain: a highlighted word, explained."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]


def test_a_highlighted_word_is_explained_with_its_context(make_client: ClientFactory) -> None:
    llm = FakeLLM(completion="  React JS is a tool for building web pages.  ")
    client = make_client(llm=llm)

    reply = client.post(
        "/api/explain", json={"term": "React  JS", "context": "I am a React JS developer."}
    )

    assert reply.json() == {"explanation": "React JS is a tool for building web pages."}
    prompt = llm.complete_calls[0][0][-1].content
    assert '"React JS"' in prompt and "I am a React JS developer." in prompt


def test_an_empty_or_too_long_highlight_is_refused(make_client: ClientFactory) -> None:
    client = make_client(llm=FakeLLM())

    assert client.post("/api/explain", json={"term": ""}).status_code == 422
    assert client.post("/api/explain", json={"term": "x" * 500}).status_code == 422

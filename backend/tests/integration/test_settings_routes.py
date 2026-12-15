"""GET/PUT /api/settings with fakes."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from tests.fakes.fake_llm import FakeLLM


def test_changing_the_model_preloads_it(make_client: Callable[..., TestClient]) -> None:
    llm = FakeLLM()
    client = make_client(llm=llm)

    response = client.put("/api/settings", json={"model": {"chat_model": "qwen3:4b-instruct"}})

    assert response.status_code == 200
    assert [options.model for options in llm.loaded] == ["qwen3:4b-instruct"]


def test_invalid_settings_are_rejected(make_client: Callable[..., TestClient]) -> None:
    response = make_client().put("/api/settings", json={"model": {"memory_messages": 99}})

    assert response.status_code == 422

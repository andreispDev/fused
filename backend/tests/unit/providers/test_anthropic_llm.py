"""AnthropicLLM against a fake Anthropic server (no network)."""

import json
from pathlib import Path
from typing import Any

import anthropic
import httpx2
import pytest

from app.core.constants import CLAUDE_FALLBACK_BETA, CLAUDE_REFUSAL_MESSAGE
from app.core.errors import CloudError, CloudNotSignedIn, CloudUnavailable
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.anthropic.llm import AnthropicLLM
from app.providers.anthropic.messages import build_request, json_part

TURNS = [
    ChatTurn(MessageRole.SYSTEM, "Be kind."),
    ChatTurn(MessageRole.ASSISTANT, "Hi! Ask me anything."),
    ChatTurn(MessageRole.USER, "What is 2+2?"),
]


def options(model: str = "claude-opus-5-5", json_mode: bool = False) -> GenerationOptions:
    return GenerationOptions(model, 0.3, num_ctx=8192, keep_alive="5m", json_mode=json_mode)


def sse(*events: dict[str, Any]) -> bytes:
    return "".join(f"event: {e['type']}\ndata: {json.dumps(e)}\n\n" for e in events).encode()


def stream_body(text: str, stop_reason: str = "end_turn") -> bytes:
    message: dict[str, Any] = {
        "id": "msg_1", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
        "content": [], "stop_reason": None, "stop_sequence": None,
        "usage": {"input_tokens": 5, "output_tokens": 0},
    }  # fmt: skip
    events: list[dict[str, Any]] = [
        {"type": "message_start", "message": message},
        {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}},
    ]
    if text:
        events.append(
            {"type": "content_block_delta", "index": 0,
             "delta": {"type": "text_delta", "text": text}}  # fmt: skip
        )
    events += [
        {"type": "content_block_stop", "index": 0},
        {"type": "message_delta", "delta": {"stop_reason": stop_reason, "stop_sequence": None},
         "usage": {"output_tokens": 3}},  # fmt: skip
        {"type": "message_stop"},
    ]
    return sse(*events)


class FakeAnthropic:
    """Records requests and answers with a fixed response."""

    def __init__(self, status: int = 200, body: bytes = b"", fail: bool = False) -> None:
        self.status, self.body, self.fail = status, body, fail
        self.requests: list[httpx2.Request] = []
        self.keys: list[str | None] = []

    def handle(self, request: httpx2.Request) -> httpx2.Response:
        self.requests.append(request)
        if self.fail:
            raise httpx2.ConnectError("offline", request=request)
        headers = {
            "content-type": "text/event-stream" if self.status == 200 else "application/json"
        }
        return httpx2.Response(self.status, content=self.body, headers=headers)

    def client(self, key: str | None) -> anthropic.AsyncAnthropic:
        self.keys.append(key)
        http = anthropic.DefaultAsyncHttpxClient(transport=httpx2.MockTransport(self.handle))
        return anthropic.AsyncAnthropic(api_key=key or "none", http_client=http, max_retries=0)


def llm(server: FakeAnthropic, key: str | None = "sk-test") -> AnthropicLLM:
    return AnthropicLLM(lambda: key, server.client)


def test_request_moves_system_out_and_starts_with_the_user() -> None:
    request = build_request(TURNS, options())

    assert request["system"] == "Be kind."
    assert request["messages"] == [{"role": "user", "content": "What is 2+2?"}]
    assert "temperature" not in request
    assert request["betas"] == [CLAUDE_FALLBACK_BETA]
    assert request["fallbacks"] == "default"


def test_older_models_get_no_fallback() -> None:
    assert "fallbacks" not in build_request(TURNS, options("claude-haiku-5-5"))


def test_pictures_are_sent_as_base64_images() -> None:
    turn = ChatTurn(MessageRole.USER, "Read this", images=(b"png-bytes",))

    content = build_request([turn], options())["messages"][0]["content"]

    assert content[0]["source"] == {"type": "base64", "media_type": "image/png",
                                    "data": "cG5nLWJ5dGVz"}  # fmt: skip
    assert content[1] == {"type": "text", "text": "Read this"}


def test_json_part_drops_a_code_fence() -> None:
    assert json_part('Here:\n```json\n{"a": 1}\n```') == '{"a": 1}'
    assert json_part("no json") == "no json"


async def test_stream_yields_the_answer_text() -> None:
    server = FakeAnthropic(body=stream_body("Four."))

    tokens = [token async for token in llm(server).stream(TURNS, options())]

    assert "".join(tokens) == "Four."
    sent = json.loads(server.requests[0].content)
    assert sent["model"] == "claude-opus-5-5"
    headers = server.requests[0].headers
    assert "sk-test" in headers.get("x-api-key", "") + headers.get("authorization", "")


async def test_a_refusal_with_no_text_gets_a_clear_message() -> None:
    server = FakeAnthropic(body=stream_body("", stop_reason="refusal"))

    assert await llm(server).complete(TURNS, options()) == CLAUDE_REFUSAL_MESSAGE


async def test_a_new_key_makes_a_new_client() -> None:
    server, keys = FakeAnthropic(body=stream_body("ok")), ["key-one-aaaa"]
    provider = AnthropicLLM(lambda: keys[0], server.client)

    await provider.complete(TURNS, options())
    keys[0] = "key-two-bbbb"
    await provider.complete(TURNS, options())

    assert server.keys == ["key-one-aaaa", "key-two-bbbb"]


def api_error(kind: str) -> bytes:
    return json.dumps({"type": "error", "error": {"type": kind, "message": "no"}}).encode()


@pytest.mark.parametrize(
    ("server", "error"),
    [
        (FakeAnthropic(401, api_error("authentication_error")), CloudNotSignedIn),
        (FakeAnthropic(429, api_error("rate_limit_error")), CloudError),
        (FakeAnthropic(fail=True), CloudUnavailable),
    ],
)
async def test_failures_become_clear_errors(server: FakeAnthropic, error: type[Exception]) -> None:
    with pytest.raises(error):
        await llm(server).complete(TURNS, options())


async def test_list_models_keeps_only_claude_models() -> None:
    def model(model_id: str) -> dict[str, str]:
        return {"type": "model", "id": model_id, "display_name": model_id,
                "created_at": "2026-01-01T00:00:00Z"}  # fmt: skip

    page = {"data": [model("claude-opus-5-5"), model("other-model")], "has_more": False,
            "first_id": "claude-opus-5-5", "last_id": "other-model"}  # fmt: skip
    body = json.dumps(page).encode()
    server = FakeAnthropic(body=body)

    assert await llm(server).list_models() == ["claude-opus-5-5"]


async def test_no_key_and_no_sign_in_asks_the_user_to_sign_in(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    for name in (
        "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_PROFILE",
        "ANTHROPIC_IDENTITY_TOKEN", "ANTHROPIC_IDENTITY_TOKEN_FILE", "ANTHROPIC_FEDERATION_RULE_ID",
    ):  # fmt: skip
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("ANTHROPIC_CONFIG_DIR", str(tmp_path))  # no `ant auth login` profile
    provider = AnthropicLLM(lambda: None)

    with pytest.raises(CloudNotSignedIn):
        await provider.list_models()

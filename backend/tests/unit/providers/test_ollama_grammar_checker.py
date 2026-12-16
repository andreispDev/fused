import json

import httpx
import pytest
import respx

from app.core.errors import GrammarReplyInvalid
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn, GenerationOptions, GrammarSuggestion
from app.providers.ollama.grammar_checker import OllamaGrammarChecker
from app.providers.ollama.http_client import OllamaHttpClient
from tests.fakes.fake_dashboard import FakeUsageRecorder

BASE = "http://ollama.test"
OPTIONS = GenerationOptions("m", 0.0, 2048, "5m", json_mode=True)
MESSAGES = [ChatTurn(MessageRole.USER, "TEXT: she go")]


def reply(content: str) -> httpx.Response:
    return httpx.Response(200, json={"message": {"content": content}, "done": True})


@respx.mock
async def test_valid_json_becomes_suggestions_and_json_mode_is_requested() -> None:
    body = {"corrected": "She goes.", "issues": [{"original": "she go", "suggestion": "She goes"}]}
    route = respx.post(f"{BASE}/api/chat").mock(return_value=reply(json.dumps(body)))

    result = await OllamaGrammarChecker(OllamaHttpClient(BASE), FakeUsageRecorder()).check(
        MESSAGES, OPTIONS
    )

    assert result.corrected == "She goes."
    assert result.suggestions == [GrammarSuggestion("she go", "She goes", "")]
    sent = json.loads(route.calls[0].request.content)
    assert (sent["format"], sent["stream"], sent["options"]["temperature"]) == ("json", False, 0.0)


@respx.mock
@pytest.mark.parametrize("content", ["not json", '{"issues": []}', '{"corrected": 3}'])
async def test_other_shapes_raise(content: str) -> None:
    respx.post(f"{BASE}/api/chat").mock(return_value=reply(content))

    with pytest.raises(GrammarReplyInvalid):
        await OllamaGrammarChecker(OllamaHttpClient(BASE), FakeUsageRecorder()).check(
            MESSAGES, OPTIONS
        )

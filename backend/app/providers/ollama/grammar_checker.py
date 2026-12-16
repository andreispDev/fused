"""GrammarChecker backed by Ollama's JSON mode."""

from pydantic import BaseModel, ValidationError

from app.core.constants import OLLAMA_CHAT_PATH
from app.core.errors import GrammarReplyInvalid
from app.domain.enums import UsageKind
from app.domain.interfaces import UsageRecorder
from app.domain.models import ChatTurn, GenerationOptions, GrammarResult, GrammarSuggestion
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.llm import build_chat_payload, content_of
from app.providers.ollama.usage import stats_of


class _Issue(BaseModel):
    original: str
    suggestion: str
    reason: str = ""


class _Reply(BaseModel):
    """The JSON shape the grammar prompt asks for."""

    corrected: str
    issues: list[_Issue] = []


class OllamaGrammarChecker:
    """Implements GrammarChecker: one non-streamed call with format=json, checked by Pydantic."""

    def __init__(self, http: OllamaHttpClient, usage: UsageRecorder) -> None:
        self._http = http
        self._usage = usage

    async def check(self, messages: list[ChatTurn], options: GenerationOptions) -> GrammarResult:
        """The validated reply; GrammarReplyInvalid if the model returned another shape."""
        payload = build_chat_payload(messages, options, stream=False)
        response = await self._http.post_json(OLLAMA_CHAT_PATH, payload)
        text = content_of(response)
        self._usage.record(stats_of(response, UsageKind.GRAMMAR, options.model))
        try:
            reply = _Reply.model_validate_json(text)
        except ValidationError as exc:
            raise GrammarReplyInvalid() from exc
        suggestions = [GrammarSuggestion(i.original, i.suggestion, i.reason) for i in reply.issues]
        return GrammarResult(reply.corrected, suggestions)

"""LLM and model list backed by Anthropic's Messages API (Claude). Opt-in: it uses the internet."""

from collections.abc import AsyncIterator, Callable

import anthropic

from app.core.constants import CLAUDE_REFUSAL_MESSAGE, CLOUD_MODEL_PREFIX
from app.core.errors import CloudNotSignedIn
from app.domain.models import ChatTurn, GenerationOptions
from app.providers.anthropic.messages import build_request, cloud_error, json_part


def _has_credentials(client: anthropic.AsyncAnthropic) -> bool:
    """No key, token or sign-in found: the SDK would fail with a TypeError on the first call."""
    return any((client.api_key, client.auth_token, client.credentials))


def default_client(api_key: str | None) -> anthropic.AsyncAnthropic:
    """The key saved in Settings; without one, the SDK's own sign-in or ANTHROPIC_API_KEY."""
    return anthropic.AsyncAnthropic(api_key=api_key) if api_key else anthropic.AsyncAnthropic()


class AnthropicLLM:
    """Implements LLM and ModelCatalog over the Anthropic SDK."""

    def __init__(
        self,
        api_key: Callable[[], str | None],
        make_client: Callable[[str | None], anthropic.AsyncAnthropic] = default_client,
    ) -> None:
        self._api_key = api_key
        self._make_client = make_client
        self._client: anthropic.AsyncAnthropic | None = None
        self._client_key: str | None = None

    def _get_client(self) -> anthropic.AsyncAnthropic:
        """Made on first use (the app starts fine with no key) and again when the key changes."""
        key = self._api_key()
        if self._client is None or key != self._client_key:
            try:
                self._client = self._make_client(key)
            except anthropic.AnthropicError as exc:
                raise cloud_error(exc) from exc
            self._client_key = key
        if not _has_credentials(self._client):
            raise CloudNotSignedIn()
        return self._client

    async def stream(
        self, messages: list[ChatTurn], options: GenerationOptions
    ) -> AsyncIterator[str]:
        """Yield the answer piece by piece (thinking is not shown)."""
        request = build_request(messages, options)
        try:
            async with self._get_client().beta.messages.stream(**request) as stream:
                wrote = False
                async for text in stream.text_stream:
                    wrote = wrote or bool(text)
                    yield text
                final = await stream.get_final_message()
        except anthropic.AnthropicError as exc:
            raise cloud_error(exc) from exc
        if final.stop_reason == "refusal" and not wrote:
            yield CLAUDE_REFUSAL_MESSAGE

    async def complete(self, messages: list[ChatTurn], options: GenerationOptions) -> str:
        """Return the whole answer at once (streamed underneath: thinking can take a while)."""
        text = "".join([piece async for piece in self.stream(messages, options)])
        return json_part(text) if options.json_mode else text

    async def list_models(self) -> list[str]:
        """Claude models this account can use, sorted A-Z."""
        try:
            ids = [model.id async for model in self._get_client().models.list()]
        except anthropic.AnthropicError as exc:
            raise cloud_error(exc) from exc
        return sorted(model for model in ids if model.startswith(CLOUD_MODEL_PREFIX))

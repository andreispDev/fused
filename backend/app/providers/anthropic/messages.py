"""Our chat messages → an Anthropic Messages API request, and Anthropic errors → AppErrors."""

import base64
import json
import re
from typing import Any

import anthropic

from app.core.constants import (
    CLAUDE_FALLBACK_BETA,
    CLAUDE_FALLBACK_MODELS,
    CLAUDE_MAX_TOKENS,
    CLOUD_BUSY_MESSAGE,
)
from app.core.errors import AppError, CloudError, CloudNotSignedIn, CloudUnavailable
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn, GenerationOptions

_JSON_OBJECT = re.compile(r"\{.*\}", re.DOTALL)


def _content(turn: ChatTurn) -> str | list[dict[str, Any]]:
    if not turn.images:
        return turn.content
    images = [
        {
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": "image/png",
                "data": base64.standard_b64encode(image).decode("ascii"),
            },
        }
        for image in turn.images
    ]
    return [*images, {"type": "text", "text": turn.content}]


def build_request(messages: list[ChatTurn], options: GenerationOptions) -> dict[str, Any]:
    """Keyword arguments for `client.beta.messages.stream(...)`.

    No temperature: current Claude models refuse it. System turns become the `system` field,
    and the conversation must start with a user turn.
    """
    system = "\n\n".join(turn.content for turn in messages if turn.role == MessageRole.SYSTEM)
    turns = [
        {"role": turn.role.value, "content": _content(turn)}
        for turn in messages
        if turn.role != MessageRole.SYSTEM
    ]
    while turns and turns[0]["role"] != MessageRole.USER.value:
        turns.pop(0)
    request: dict[str, Any] = {
        "model": options.model,
        "max_tokens": CLAUDE_MAX_TOKENS,
        "messages": turns,
    }
    if system:
        request["system"] = system
    if options.model in CLAUDE_FALLBACK_MODELS:
        request["betas"] = [CLAUDE_FALLBACK_BETA]
        request["fallbacks"] = "default"
    return request


def json_part(text: str) -> str:
    """The JSON object in a reply. Claude may wrap it in a ```json fence or a sentence."""
    match = _JSON_OBJECT.search(text)
    if match is None:
        return text
    try:
        json.loads(match.group(0))
    except ValueError:
        return text
    return match.group(0)


def cloud_error(exc: anthropic.AnthropicError) -> AppError:
    """A clear message for each kind of Anthropic failure."""
    if isinstance(exc, anthropic.AuthenticationError | anthropic.PermissionDeniedError):
        return CloudNotSignedIn()
    if isinstance(exc, anthropic.RateLimitError):
        return CloudError(CLOUD_BUSY_MESSAGE)
    if isinstance(exc, anthropic.APIStatusError):
        return CloudError(f"Claude returned an error: {exc.message}")
    if isinstance(exc, anthropic.APIConnectionError):
        return CloudUnavailable()
    return CloudNotSignedIn()  # no credentials found at all

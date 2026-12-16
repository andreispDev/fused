"""ASGI middleware: security headers and the rate limit (plain ASGI, so streaming is untouched)."""

import json

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.rate_limit import FixedWindowLimiter
from app.core.errors import RateLimited

_HEADERS = list[tuple[bytes, bytes]]


class SecurityHeadersMiddleware:
    """Adds fixed security headers to every HTTP response."""

    def __init__(self, app: ASGIApp, headers: dict[str, str]) -> None:
        self._app = app
        self._headers: _HEADERS = [(k.lower().encode(), v.encode()) for k, v in headers.items()]

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        """Pass the request on; add the headers when the response starts."""
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                message["headers"] = [*message.get("headers", []), *self._headers]
            await send(message)

        await self._app(scope, receive, send_with_headers)


class RateLimitMiddleware:
    """Answers 429 once a client has used up its request budget."""

    def __init__(self, app: ASGIApp, limiter: FixedWindowLimiter) -> None:
        self._app = app
        self._limiter = limiter

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        """Refuse the request if over budget, else pass it on."""
        client = scope.get("client")
        if scope["type"] != "http" or self._limiter.allow(client[0] if client else "unknown"):
            await self._app(scope, receive, send)
            return
        error = RateLimited()
        body = json.dumps({"error": error.code, "message": error.message}).encode()
        headers = [(b"content-type", b"application/json")]
        await send({"type": "http.response.start", "status": error.status_code, "headers": headers})
        await send({"type": "http.response.body", "body": body})

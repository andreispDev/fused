"""ASGI middleware: security headers, rate limit, origin check (plain ASGI: streaming untouched)."""

import json
from urllib.parse import urlsplit

from starlette.datastructures import Headers
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.rate_limit import FixedWindowLimiter
from app.core.constants import STATE_CHANGING_METHODS
from app.core.errors import AppError, ForeignOrigin, RateLimited

_HEADERS = list[tuple[bytes, bytes]]


async def _send_error(send: Send, error: AppError) -> None:
    """Answer with the error as JSON, the same shape as the AppError handler in main.py."""
    body = json.dumps({"error": error.code, "message": error.message}).encode()
    headers = [(b"content-type", b"application/json")]
    await send({"type": "http.response.start", "status": error.status_code, "headers": headers})
    await send({"type": "http.response.body", "body": body})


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
        await _send_error(send, RateLimited())


class OriginCheckMiddleware:
    """Refuses changes sent by another website's page.

    CORS only stops other sites from reading replies; a bodiless POST (like "Forgot PIN")
    still runs. Browsers always send Origin on such requests, so a foreign one is refused.
    No Origin means a non-browser client (curl, tests), which CORS never covered anyway.
    """

    def __init__(self, app: ASGIApp, allowed_origins: list[str]) -> None:
        self._app = app
        self._allowed = set(allowed_origins)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        """Pass the request on unless it changes something and comes from a foreign page."""
        if scope["type"] != "http" or scope["method"] not in STATE_CHANGING_METHODS:
            await self._app(scope, receive, send)
            return
        headers = Headers(scope=scope)
        origin = headers.get("origin")
        if origin is None or self._is_trusted(origin, headers.get("host", "")):
            await self._app(scope, receive, send)
            return
        await _send_error(send, ForeignOrigin())

    def _is_trusted(self, origin: str, host: str) -> bool:
        """An allowed origin, or the server's own (the desktop app serves its screens itself)."""
        return origin in self._allowed or urlsplit(origin).netloc == host

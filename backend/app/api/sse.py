"""The one place that formats server-sent events."""

import json
import logging
from collections.abc import AsyncIterator

from fastapi.responses import StreamingResponse

from app.core.constants import INTERNAL_ERROR_MESSAGE
from app.domain.models import StreamEvent

logger = logging.getLogger(__name__)

SSE_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}


def format_event(event: StreamEvent) -> str:
    """One SSE frame: `event: <type>` + `data: <json>` + blank line."""
    data = json.dumps(event.data, ensure_ascii=False)
    return f"event: {event.type.value}\ndata: {data}\n\n"


async def _encode(events: AsyncIterator[StreamEvent]) -> AsyncIterator[str]:
    try:
        async for event in events:
            yield format_event(event)
    except Exception:
        # Boundary: once streaming has started we can't send an HTTP error,
        # so an unexpected bug ends the stream with an error event instead.
        logger.exception("Unexpected error while streaming")
        yield format_event(StreamEvent.error("internal_error", INTERNAL_ERROR_MESSAGE))


def sse_response(events: AsyncIterator[StreamEvent]) -> StreamingResponse:
    """Wrap a stream of events as an HTTP text/event-stream response."""
    return StreamingResponse(_encode(events), media_type="text/event-stream", headers=SSE_HEADERS)

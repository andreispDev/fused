"""A per-client request budget, so a runaway script or page can't flood the models."""

from collections.abc import Callable
from time import monotonic


class FixedWindowLimiter:
    """At most `limit` requests per client in each `window_seconds` window."""

    def __init__(
        self, limit: int, window_seconds: float, clock: Callable[[], float] = monotonic
    ) -> None:
        self._limit = limit
        self._window = window_seconds
        self._clock = clock
        self._windows: dict[str, tuple[float, int]] = {}  # client -> (window start, count)

    def allow(self, client: str) -> bool:
        """Count one request; False once the client is over budget for this window."""
        now = self._clock()
        start, count = self._windows.get(client, (now, 0))
        if now - start >= self._window:
            start, count = now, 0
        self._windows[client] = (start, count + 1)
        return count < self._limit

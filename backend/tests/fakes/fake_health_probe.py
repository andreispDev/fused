"""Fake HealthProbe: lets tests pretend Ollama is up or down."""


class FakeHealthProbe:
    """Implements HealthProbe with a fixed answer."""

    def __init__(self, reachable: bool = True) -> None:
        self.reachable = reachable
        self.calls = 0

    async def is_reachable(self) -> bool:
        """Return the configured answer and count the call."""
        self.calls += 1
        return self.reachable

"""One heavy job at a time (reading files, scans): together they would fill the memory."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager


class JobQueue:
    """First come, first served."""

    def __init__(self) -> None:
        self._turn = asyncio.Lock()

    @asynccontextmanager
    async def turn(self) -> AsyncIterator[None]:
        """Wait for the jobs before this one, then run."""
        async with self._turn:
            yield

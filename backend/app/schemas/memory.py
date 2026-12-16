"""Response shape for /api/memory."""

from pydantic import BaseModel


class MemoryOut(BaseModel):
    """What the app remembers about the user across chats."""

    facts: list[str]

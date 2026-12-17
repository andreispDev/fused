"""Response shape for GET /api/health."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Is the API up, and can it reach Ollama?"""

    ok: bool
    ollama: bool
    # The desktop app shows reminders from the tray; the page shows them only in website mode.
    desktop: bool = False

"""Reports whether the backend and its dependencies are up."""

from app.domain.interfaces import HealthProbe
from app.schemas.health import HealthResponse


class HealthService:
    """Checks Ollama and reports overall health."""

    def __init__(self, ollama: HealthProbe) -> None:
        self._ollama = ollama

    async def check(self) -> HealthResponse:
        """The API is up if this runs; Ollama may or may not be."""
        return HealthResponse(ok=True, ollama=await self._ollama.is_reachable())

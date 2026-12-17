"""Reports whether the backend and its dependencies are up."""

from app.domain.interfaces import HealthProbe
from app.schemas.health import HealthResponse


class HealthService:
    """Checks Ollama and reports overall health."""

    def __init__(self, ollama: HealthProbe, desktop: bool = False) -> None:
        self._ollama = ollama
        self._desktop = desktop

    async def check(self) -> HealthResponse:
        """The API is up if this runs; Ollama may or may not be."""
        return HealthResponse(
            ok=True, ollama=await self._ollama.is_reachable(), desktop=self._desktop
        )

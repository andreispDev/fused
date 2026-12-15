"""The single wiring point: the only place that creates concrete classes."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.core.config import EnvConfig, get_config
from app.providers.ollama.http_client import OllamaHttpClient
from app.services.health_service import HealthService

Closer = Callable[[], Awaitable[None]]


@dataclass(frozen=True)
class Container:
    """All services the routes can use, already wired together."""

    health: HealthService
    closers: tuple[Closer, ...] = ()

    async def aclose(self) -> None:
        """Release resources (HTTP connections, DB handles) on shutdown."""
        for close in self.closers:
            await close()


def build_container(cfg: EnvConfig) -> Container:
    """Create real providers and inject them into services."""
    ollama_http = OllamaHttpClient(cfg.ollama_base_url)
    return Container(health=HealthService(ollama_http), closers=(ollama_http.aclose,))


@lru_cache
def get_container() -> Container:
    """The app-wide container. Tests override this with fakes."""
    return build_container(get_config())


def get_health_service(container: Annotated[Container, Depends(get_container)]) -> HealthService:
    """FastAPI dependency for HealthService."""
    return container.health

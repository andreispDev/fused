"""GET /api/health."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_health_service
from app.schemas.health import HealthResponse
from app.services.health_service import HealthService

router = APIRouter(tags=["health"])


@router.get("/health")
async def health(service: Annotated[HealthService, Depends(get_health_service)]) -> HealthResponse:
    """Report whether the API and Ollama are reachable."""
    return await service.check()

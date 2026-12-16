"""/api/dashboard: usage numbers and live system status."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_system_status_service, get_usage_stats_service
from app.schemas.dashboard import SystemOut, UsageOut
from app.services.system_status_service import SystemStatusService
from app.services.usage_stats_service import UsageStatsService

router = APIRouter(prefix="/dashboard", tags=["dashboard"])
Usage = Annotated[UsageStatsService, Depends(get_usage_stats_service)]
System = Annotated[SystemStatusService, Depends(get_system_status_service)]


@router.get("/usage")
def get_usage(service: Usage) -> UsageOut:
    """Counts, questions per day and model speed."""
    return service.usage()


@router.get("/system")
async def get_system(service: System) -> SystemOut:
    """CPU, memory, disk and Ollama models right now."""
    return await service.status()

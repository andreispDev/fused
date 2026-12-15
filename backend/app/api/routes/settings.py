"""GET/PUT /api/settings."""

from typing import Annotated, Any

from fastapi import APIRouter, BackgroundTasks, Body, Depends

from app.core.container import get_model_service, get_settings_service
from app.schemas.settings import UserSettings
from app.services.model_service import ModelService
from app.services.settings_service import SettingsService

router = APIRouter(prefix="/settings", tags=["settings"])
Service = Annotated[SettingsService, Depends(get_settings_service)]
Models = Annotated[ModelService, Depends(get_model_service)]


@router.get("")
def get_settings(service: Service) -> UserSettings:
    """All settings, with defaults filled in."""
    return service.get()


@router.put("")
def update_settings(
    changes: Annotated[dict[str, Any], Body()],
    service: Service,
    models: Models,
    background: BackgroundTasks,
) -> UserSettings:
    """Partial update, e.g. {"model": {"chat_model": "phi3:3.8b"}}; preloads the chosen model."""
    updated = service.update(changes)
    background.add_task(models.warm_up, updated.model)
    return updated

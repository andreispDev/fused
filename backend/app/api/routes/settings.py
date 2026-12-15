"""GET/PUT /api/settings."""

from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends

from app.core.container import get_settings_service
from app.schemas.settings import UserSettings
from app.services.settings_service import SettingsService

router = APIRouter(prefix="/settings", tags=["settings"])
Service = Annotated[SettingsService, Depends(get_settings_service)]


@router.get("")
def get_settings(service: Service) -> UserSettings:
    """All settings, with defaults filled in."""
    return service.get()


@router.put("")
def update_settings(changes: Annotated[dict[str, Any], Body()], service: Service) -> UserSettings:
    """Partial update, e.g. {"model": {"chat_model": "phi3:3.8b"}}."""
    return service.update(changes)

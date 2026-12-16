"""GET/PUT/DELETE /api/cloud-key: the Anthropic API key for Claude models."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_cloud_key_service
from app.schemas.cloud import CloudKeyStatus, SaveCloudKey
from app.services.cloud_key_service import CloudKeyService

router = APIRouter(prefix="/cloud-key", tags=["cloud"])
Service = Annotated[CloudKeyService, Depends(get_cloud_key_service)]


@router.get("")
def key_status(service: Service) -> CloudKeyStatus:
    """Whether a key is saved (never the key itself)."""
    return service.status()


@router.put("")
def save_key(body: SaveCloudKey, service: Service) -> CloudKeyStatus:
    """Save or replace the key."""
    return service.save(body.api_key)


@router.delete("")
def remove_key(service: Service) -> CloudKeyStatus:
    """Forget the key."""
    return service.remove()

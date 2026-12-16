"""/api/lock: the PIN lock. Reachable while locked (it's how you unlock)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_lock_service
from app.schemas.lock import ChangePinIn, LockStatusOut, PinIn
from app.services.lock_service import LockService

router = APIRouter(prefix="/lock", tags=["lock"])
Service = Annotated[LockService, Depends(get_lock_service)]
NO_CONTENT = status.HTTP_204_NO_CONTENT


@router.get("")
def get_lock_status(service: Service) -> LockStatusOut:
    """Is the lock on, and is the app locked now?"""
    return service.status()


@router.post("/enable", status_code=NO_CONTENT)
def enable_lock(body: PinIn, service: Service) -> Response:
    """Turn the lock on with this PIN."""
    service.enable(body.pin)
    return Response(status_code=NO_CONTENT)


@router.post("/unlock", status_code=NO_CONTENT)
def unlock(body: PinIn, service: Service) -> Response:
    """Unlock with the PIN."""
    service.unlock(body.pin)
    return Response(status_code=NO_CONTENT)


@router.post("/lock", status_code=NO_CONTENT)
def lock_now(service: Service) -> Response:
    """Lock the app now."""
    service.lock()
    return Response(status_code=NO_CONTENT)


@router.post("/change", status_code=NO_CONTENT)
def change_pin(body: ChangePinIn, service: Service) -> Response:
    """Change the PIN (the old one is needed)."""
    service.change_pin(body.old_pin, body.new_pin)
    return Response(status_code=NO_CONTENT)


@router.post("/disable", status_code=NO_CONTENT)
def disable_lock(body: PinIn, service: Service) -> Response:
    """Turn the lock off (the PIN is needed)."""
    service.disable(body.pin)
    return Response(status_code=NO_CONTENT)


@router.post("/reset", status_code=NO_CONTENT)
async def reset_lock(service: Service) -> Response:
    """Forgot the PIN: delete every chat and turn the lock off."""
    await service.reset()
    return Response(status_code=NO_CONTENT)

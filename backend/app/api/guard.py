"""Refuse requests while the app is locked (every router except health and lock uses this)."""

from typing import Annotated

from fastapi import Depends

from app.core.container import get_lock_service
from app.core.errors import AppLocked
from app.services.lock_service import LockService


def require_unlocked(lock: Annotated[LockService, Depends(get_lock_service)]) -> None:
    """AppLocked (423) if the lock is on and the app isn't unlocked; else note the activity."""
    if lock.is_locked():
        raise AppLocked()
    lock.touch()

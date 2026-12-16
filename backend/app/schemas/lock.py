"""Request/response shapes for /api/lock."""

from pydantic import BaseModel, Field

from app.core.constants import PIN_PATTERN


class PinIn(BaseModel):
    """A PIN: 4 to 12 digits."""

    pin: str = Field(pattern=PIN_PATTERN)


class ChangePinIn(BaseModel):
    """POST /api/lock/change body."""

    old_pin: str = Field(pattern=PIN_PATTERN)
    new_pin: str = Field(pattern=PIN_PATTERN)


class LockStatusOut(BaseModel):
    """Is the PIN lock on, and is the app locked right now?"""

    enabled: bool
    locked: bool

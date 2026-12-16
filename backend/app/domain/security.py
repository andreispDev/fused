"""Shapes for the PIN lock. No framework imports."""

from dataclasses import dataclass


@dataclass(frozen=True)
class WrappedKey:
    """The data key, encrypted with a key made from the PIN. Text (base64) so it stores anywhere."""

    salt: str
    blob: str

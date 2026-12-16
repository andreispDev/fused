"""Holds the data key in memory while the app is unlocked. It is never written to disk."""


class Vault:
    """Open (key in memory) or closed (no key)."""

    def __init__(self) -> None:
        self._key: bytes | None = None

    @property
    def is_open(self) -> bool:
        """True while the data key is in memory."""
        return self._key is not None

    def open_with(self, key: bytes) -> None:
        """Keep the data key until close()."""
        self._key = key

    def close(self) -> None:
        """Forget the data key."""
        self._key = None

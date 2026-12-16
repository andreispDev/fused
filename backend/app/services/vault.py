"""Holds the data key in memory while the app is unlocked, and encrypts chat text with it."""

from app.core.constants import ENCRYPTED_PREFIX, UNREADABLE_PLACEHOLDER
from app.core.errors import AppLocked
from app.domain.interfaces import Crypto


class Vault:
    """Implements Cipher. The key is never written anywhere; it lives here until close()."""

    def __init__(self, crypto: Crypto) -> None:
        self._crypto = crypto
        self._key: bytes | None = None
        self._required = False  # lock on: new text must be encrypted
        self._forgetting = False  # after "Forgot PIN": unreadable text is shown as a placeholder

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

    def require_encryption(self, required: bool) -> None:
        """On: seal() encrypts (and refuses without a key). Off: seal() stores plain text."""
        self._required = required

    def forget_unreadable(self) -> None:
        """Let encrypted text read as a placeholder, so it can be deleted without the key."""
        self._forgetting = True

    def seal(self, text: str) -> str:
        """Text as it should be stored now. Never plain text while encryption is required."""
        if not self._required:
            return text
        if self._key is None:
            raise AppLocked()
        return ENCRYPTED_PREFIX + self._crypto.encrypt(self._key, text)

    def open(self, text: str) -> str:
        """Stored text as readable text (plain text passes through)."""
        if not text.startswith(ENCRYPTED_PREFIX):
            return text
        if self._key is not None:
            return self._crypto.decrypt(self._key, text.removeprefix(ENCRYPTED_PREFIX))
        if self._forgetting:
            return UNREADABLE_PLACEHOLDER
        raise AppLocked()

"""The Anthropic API key the user pasted in Settings."""

from app.core.constants import ANTHROPIC_KEY_NAME, API_KEY_HINT_CHARS
from app.domain.interfaces import SecretStore
from app.schemas.cloud import CloudKeyStatus


class CloudKeyService:
    """Saves, removes and hands out the key. It is never logged or returned in full."""

    def __init__(self, store: SecretStore) -> None:
        self._store = store

    def current(self) -> str | None:
        """The saved key, for the Anthropic provider only."""
        return self._store.get(ANTHROPIC_KEY_NAME)

    def status(self) -> CloudKeyStatus:
        """Saved or not, and the key's last characters so the user can tell keys apart."""
        key = self.current()
        if key is None:
            return CloudKeyStatus(saved=False)
        return CloudKeyStatus(saved=True, ending=key[-API_KEY_HINT_CHARS:])

    def save(self, key: str) -> CloudKeyStatus:
        """Save or replace the key."""
        self._store.put(ANTHROPIC_KEY_NAME, key)
        return self.status()

    def remove(self) -> CloudKeyStatus:
        """Forget the key."""
        self._store.delete(ANTHROPIC_KEY_NAME)
        return self.status()

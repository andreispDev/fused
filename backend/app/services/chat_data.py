"""All stored chat text as one thing the lock can re-encrypt or wipe."""

from collections.abc import Sequence

from app.domain.interfaces import Resealable
from app.services.conversation_service import ConversationService


class ChatData:
    """Implements ProtectedData for titles and messages."""

    def __init__(self, stores: Sequence[Resealable], conversations: ConversationService) -> None:
        self._stores = stores
        self._conversations = conversations

    def reseal(self) -> None:
        """Rewrite everything with the vault's current state (encrypt or decrypt)."""
        for store in self._stores:
            store.reseal_all()

    async def wipe(self) -> None:
        """Delete every chat, with its messages and file."""
        await self._conversations.delete_all()

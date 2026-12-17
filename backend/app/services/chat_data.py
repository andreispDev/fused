"""All stored chat text as one thing the lock can re-encrypt or wipe."""

from collections.abc import Sequence

from app.domain.interfaces import Resealable
from app.services.conversation_service import ConversationService
from app.services.folder_service import FolderService


class ChatData:
    """Implements ProtectedData for chats and projects."""

    def __init__(
        self,
        stores: Sequence[Resealable],
        conversations: ConversationService,
        folders: FolderService,
    ) -> None:
        self._stores = stores
        self._conversations = conversations
        self._folders = folders

    def reseal(self) -> None:
        """Rewrite everything with the vault's current state (encrypt or decrypt)."""
        for store in self._stores:
            store.reseal_all()

    async def wipe(self) -> None:
        """Delete every chat (messages, files) and what every project knows."""
        await self._conversations.delete_all()
        await self._folders.forget_all_projects()

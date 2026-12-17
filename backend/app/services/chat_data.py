"""All stored chat text as one thing the lock can re-encrypt or wipe."""

from collections.abc import Sequence
from typing import Protocol

from app.domain.interfaces import Resealable
from app.services.conversation_service import ConversationService
from app.services.folder_service import FolderService


class Wipeable(Protocol):
    """Stored work outside chats and projects (letters, templates) that a wipe deletes too."""

    async def delete_all(self) -> None: ...


class ChatData:
    """Implements ProtectedData for chats and projects."""

    def __init__(
        self,
        stores: Sequence[Resealable],
        conversations: ConversationService,
        folders: FolderService,
        others: Sequence[Wipeable] = (),
    ) -> None:
        self._stores = stores
        self._others = others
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
        for other in self._others:
            await other.delete_all()

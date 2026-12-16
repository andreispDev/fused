"""Create, rename and delete sidebar folders."""

from dataclasses import replace

from app.core.errors import FolderNotFound, InvalidRequest
from app.domain.interfaces import ConversationRepository, FolderRepository
from app.domain.models import Folder, new_id, utc_now
from app.schemas.folders import FolderOut


def clean_name(name: str) -> str:
    """The name without outer spaces; refuses a name that is only spaces."""
    cleaned = name.strip()
    if not cleaned:
        raise InvalidRequest("A name can't be empty.")
    return cleaned


class FolderService:
    """Folders group conversations in the sidebar."""

    def __init__(self, folders: FolderRepository, conversations: ConversationRepository) -> None:
        self._folders = folders
        self._conversations = conversations

    def list(self) -> list[FolderOut]:
        """All folders, in the order they were made."""
        return [FolderOut.model_validate(f) for f in self._folders.list_all()]

    def create(self, name: str) -> FolderOut:
        """Make a new, empty folder."""
        folder = Folder(id=new_id(), name=clean_name(name), created_at=utc_now())
        return FolderOut.model_validate(self._folders.save(folder))

    def rename(self, folder_id: str, name: str) -> FolderOut:
        """Give a folder a new name."""
        folder = self._existing(folder_id)
        return FolderOut.model_validate(self._folders.save(replace(folder, name=clean_name(name))))

    def delete(self, folder_id: str) -> None:
        """Delete a folder; its chats are kept and move back to the main list."""
        self._existing(folder_id)
        for conversation in self._conversations.list_recent():
            if conversation.folder_id == folder_id:
                self._conversations.save(replace(conversation, folder_id=None))
        self._folders.delete(folder_id)

    def require(self, folder_id: str) -> None:
        """Raise FolderNotFound unless the folder exists."""
        self._existing(folder_id)

    def _existing(self, folder_id: str) -> Folder:
        folder = self._folders.get(folder_id)
        if folder is None:
            raise FolderNotFound(folder_id)
        return folder

"""Sidebar folders, which are also projects: instructions and a default role for their chats."""

from collections.abc import Sequence
from dataclasses import replace
from typing import Protocol

from app.core.errors import FolderNotFound
from app.domain.interfaces import ConversationRepository, FolderRepository
from app.domain.models import Folder, new_id, utc_now
from app.schemas.folders import FolderOut, ProjectSettingsIn
from app.services.names import clean_name
from app.services.role_service import RoleService


class ProjectPart(Protocol):
    """Something a project owns (memory, shared files, notes, tasks), deleted with it."""

    async def forget_project(self, project_id: str) -> None: ...


class FolderService:
    """Folders group conversations in the sidebar; as projects they also shape their answers."""

    def __init__(
        self,
        folders: FolderRepository,
        conversations: ConversationRepository,
        roles: RoleService,
        parts: Sequence[ProjectPart],
    ) -> None:
        self._folders = folders
        self._conversations = conversations
        self._roles = roles
        self._parts = parts

    def list(self) -> list[FolderOut]:
        """All folders, in the order they were made."""
        return [FolderOut.model_validate(f) for f in self._folders.list_all()]

    def create(self, name: str) -> FolderOut:
        """Make a new, empty folder."""
        folder = Folder(id=new_id(), name=clean_name(name), created_at=utc_now())
        return FolderOut.model_validate(self._folders.save(folder))

    def rename(self, folder_id: str, name: str) -> FolderOut:
        """Give a folder a new name."""
        folder = self.get(folder_id)
        return FolderOut.model_validate(self._folders.save(replace(folder, name=clean_name(name))))

    def set_project(self, folder_id: str, body: ProjectSettingsIn) -> FolderOut:
        """Change what the project is for and the role its new chats start with."""
        folder = self.get(folder_id)
        if body.default_role_id is not None:
            self._roles.require(body.default_role_id)
        changed = replace(
            folder, instructions=body.instructions.strip(), default_role_id=body.default_role_id
        )
        return FolderOut.model_validate(self._folders.save(changed))

    async def delete(self, folder_id: str) -> None:
        """Delete a folder with all it owns (memory, files, notes, tasks); its chats are kept."""
        self.get(folder_id)
        await self._forget(folder_id)
        for conversation in self._conversations.list_recent():
            if conversation.folder_id == folder_id:
                self._conversations.save(replace(conversation, folder_id=None))
        self._folders.delete(folder_id)

    async def forget_all_projects(self) -> None:
        """Forgot the PIN: drop what every project knows (it can't be decrypted), keep the names."""
        for folder in self._folders.list_all():
            await self._forget(folder.id)
            self._folders.save(replace(folder, instructions=""))

    async def _forget(self, project_id: str) -> None:
        for part in self._parts:
            await part.forget_project(project_id)

    def require(self, folder_id: str) -> None:
        """Raise FolderNotFound unless the folder exists."""
        self.get(folder_id)

    def get(self, folder_id: str) -> Folder:
        """The folder, or FolderNotFound."""
        folder = self._folders.get(folder_id)
        if folder is None:
            raise FolderNotFound(folder_id)
        return folder

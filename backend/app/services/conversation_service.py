"""Create, list, open and delete conversations."""

from dataclasses import replace

from app.core.constants import DEFAULT_CONVERSATION_TITLE
from app.core.errors import ConversationNotFound
from app.domain.interfaces import ConversationRepository, MessageRepository
from app.domain.models import Conversation, new_id, utc_now
from app.schemas.conversations import (
    ConversationDetail,
    ConversationOut,
    ConversationUpdate,
    MessageOut,
)
from app.services.file_service import FileService
from app.services.folder_service import FolderService
from app.services.names import clean_name
from app.services.role_service import RoleService


class ConversationService:
    """Conversation CRUD for the sidebar and chat window."""

    def __init__(
        self,
        conversations: ConversationRepository,
        messages: MessageRepository,
        files: FileService,
        folders: FolderService,
        roles: RoleService,
    ) -> None:
        self._roles = roles
        self._conversations = conversations
        self._messages = messages
        self._files = files
        self._folders = folders

    def list(self) -> list[ConversationOut]:
        """All conversations, most recent first."""
        return [ConversationOut.model_validate(c) for c in self._conversations.list_recent()]

    def create(self, title: str | None = None, folder_id: str | None = None) -> ConversationOut:
        """Start a new, empty conversation (inside a project: with its default role)."""
        project = self._folders.get(folder_id) if folder_id is not None else None
        now = utc_now()
        conversation = Conversation(
            id=new_id(),
            title=(title or "").strip() or DEFAULT_CONVERSATION_TITLE,
            created_at=now,
            updated_at=now,
            folder_id=folder_id,
            role_id=project.default_role_id if project else None,
        )
        return ConversationOut.model_validate(self._conversations.save(conversation))

    def update(self, conversation_id: str, changes: ConversationUpdate) -> ConversationOut:
        """Rename, pin or move a chat. Doesn't touch updated_at, so the list order stays."""
        conversation = self._existing(conversation_id)
        if changes.title is not None:
            conversation = replace(conversation, title=clean_name(changes.title))
        if changes.pinned is not None:
            conversation = replace(conversation, pinned=changes.pinned)
        if "folder_id" in changes.model_fields_set:
            if changes.folder_id is not None:
                self._folders.require(changes.folder_id)
            conversation = replace(conversation, folder_id=changes.folder_id)
        if "role_id" in changes.model_fields_set:
            if changes.role_id is not None:
                self._roles.require(changes.role_id)
            conversation = replace(conversation, role_id=changes.role_id)
        return ConversationOut.model_validate(self._conversations.save(conversation))

    def detail(self, conversation_id: str) -> ConversationDetail:
        """A conversation with all its messages and its files."""
        conversation = self._existing(conversation_id)
        messages = self._messages.list_for_conversation(conversation_id)
        return ConversationDetail(
            **ConversationOut.model_validate(conversation).model_dump(),
            messages=[MessageOut.of(m) for m in messages],
            files=self._files.files_of(conversation_id),
        )

    async def delete_all(self) -> None:
        """Delete every conversation with its messages and files."""
        for conversation in self._conversations.list_recent():
            await self.delete(conversation.id)

    async def delete(self, conversation_id: str) -> None:
        """Delete a conversation, its messages and its files."""
        await self._files.remove_all(conversation_id)  # ConversationNotFound if it doesn't exist
        if not self._conversations.delete(conversation_id):
            raise ConversationNotFound(conversation_id)

    def _existing(self, conversation_id: str) -> Conversation:
        conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFound(conversation_id)
        return conversation

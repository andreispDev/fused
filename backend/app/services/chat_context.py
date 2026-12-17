"""What a chat's role and project add to each answer."""

from app.domain.models import ChatContext, Conversation, Role
from app.services.folder_service import FolderService
from app.services.role_service import RoleService


class ChatContextBuilder:
    """Finds a chat's role and project and builds the extra prompt context from them."""

    def __init__(self, roles: RoleService, folders: FolderService) -> None:
        self._roles = roles
        self._folders = folders

    def role_of(self, conversation: Conversation) -> Role:
        """The chat's role (Tutor when it has none, or its role was deleted)."""
        return self._roles.resolve(conversation.role_id)

    async def build(self, conversation: Conversation, role: Role, question: str) -> ChatContext:
        """The role's and the project's additions to the prompt for this question."""
        instructions = ""
        if conversation.folder_id is not None:
            instructions = self._folders.get(conversation.folder_id).instructions
        return ChatContext(
            role=role.base,
            role_instructions=role.instructions,
            project_instructions=instructions,
        )

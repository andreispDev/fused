"""What a chat's role and project add to each answer."""

from app.domain.enums import RoleBase
from app.domain.models import ChatContext, Conversation, Role
from app.schemas.settings import UserSettings
from app.services.folder_service import FolderService
from app.services.project_memory import ProjectMemory
from app.services.role_service import RoleService


class ChatContextBuilder:
    """Finds a chat's role and project and builds the extra prompt context from them."""

    def __init__(self, roles: RoleService, folders: FolderService, memory: ProjectMemory) -> None:
        self._roles = roles
        self._folders = folders
        self._memory = memory

    def role_of(self, conversation: Conversation) -> Role:
        """The chat's role (Tutor when it has none, or its role was deleted)."""
        return self._roles.resolve(conversation.role_id)

    async def build(
        self, conversation: Conversation, role: Role, question: str, settings: UserSettings
    ) -> ChatContext:
        """The role's and the project's additions to the prompt for this question."""
        context = ChatContext(role=role.base, role_instructions=role.instructions)
        if conversation.folder_id is None:
            return context
        project = self._folders.get(conversation.folder_id)
        facts: tuple[str, ...] = ()
        # Reader answers only from files, so project facts never reach it (hard rule 2).
        if settings.model.remember_me and role.base != RoleBase.READER:
            facts = await self._memory.relevant(
                project.id, question, settings.model.embedding_model
            )
        return ChatContext(
            role=role.base,
            role_instructions=role.instructions,
            project_instructions=project.instructions,
            project_facts=facts,
            project_id=project.id,
        )

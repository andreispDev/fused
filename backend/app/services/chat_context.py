"""What a chat's role (and later its project) adds to each answer."""

from app.domain.models import ChatContext, Conversation, Role
from app.services.role_service import RoleService


class ChatContextBuilder:
    """Finds a chat's role and builds the extra prompt context from it."""

    def __init__(self, roles: RoleService) -> None:
        self._roles = roles

    def role_of(self, conversation: Conversation) -> Role:
        """The chat's role (Tutor when it has none, or its role was deleted)."""
        return self._roles.resolve(conversation.role_id)

    async def build(self, conversation: Conversation, role: Role, question: str) -> ChatContext:
        """The role's and the project's additions to the prompt for this question."""
        return ChatContext(role=role.base, role_instructions=role.instructions)

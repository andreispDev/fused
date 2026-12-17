"""Built-in roles, the roles the user makes from them, and which role a chat uses."""

from dataclasses import replace

from app.core.errors import InvalidRequest, RoleNotFound
from app.domain.enums import AnswerFormat, RoleBase
from app.domain.interfaces import ConversationRepository, RoleRepository
from app.domain.models import Role, new_id, utc_now
from app.schemas.roles import RoleIn, RoleOut
from app.services.folder_service import clean_name

# The id of a built-in role is its base, so "tutor" always means the default teaching role.
BUILT_IN_ROLES: tuple[Role, ...] = (
    Role(RoleBase.TUTOR.value, "Tutor", RoleBase.TUTOR, built_in=True),
    Role(RoleBase.READER.value, "Reader", RoleBase.READER, built_in=True),
    Role(RoleBase.WRITER.value, "Writer", RoleBase.WRITER, "", AnswerFormat.PLAIN, True),
    Role(RoleBase.REVIEWER.value, "Reviewer", RoleBase.REVIEWER, "", AnswerFormat.PLAIN, True),
)
DEFAULT_ROLE = BUILT_IN_ROLES[0]


class RoleService:
    """Lists, makes, changes and deletes roles; finds the role of a chat."""

    def __init__(self, roles: RoleRepository, conversations: ConversationRepository) -> None:
        self._roles = roles
        self._conversations = conversations

    def list(self) -> list[RoleOut]:
        """Built-in roles first, then the user's, oldest first."""
        return [RoleOut.model_validate(role) for role in (*BUILT_IN_ROLES, *self._roles.list_all())]

    def resolve(self, role_id: str | None) -> Role:
        """The role with this id; Tutor for None or a role that was deleted."""
        found = self._find(role_id) if role_id is not None else None
        if found is None:
            return DEFAULT_ROLE
        base = next(role for role in BUILT_IN_ROLES if role.base == found.base)
        # A copy without its own format answers like the role it was copied from.
        return replace(found, answer_format=found.answer_format or base.answer_format)

    def require(self, role_id: str) -> None:
        """Raise RoleNotFound unless the role exists."""
        if self._find(role_id) is None:
            raise RoleNotFound(role_id)

    def create(self, body: RoleIn) -> RoleOut:
        """Save a new role (a built-in base with the user's name and instructions)."""
        role = Role(
            id=new_id(),
            name=clean_name(body.name),
            base=body.base,
            instructions=body.instructions.strip(),
            answer_format=body.answer_format,
            created_at=utc_now(),
        )
        return RoleOut.model_validate(self._roles.save(role))

    def update(self, role_id: str, body: RoleIn) -> RoleOut:
        """Change one of the user's roles (built-in roles can only be copied)."""
        role = self._own(role_id)
        changed = replace(
            role,
            name=clean_name(body.name),
            base=body.base,
            instructions=body.instructions.strip(),
            answer_format=body.answer_format,
        )
        return RoleOut.model_validate(self._roles.save(changed))

    def delete(self, role_id: str) -> None:
        """Delete one of the user's roles; chats that used it go back to its built-in base."""
        role = self._own(role_id)
        for conversation in self._conversations.list_recent():
            if conversation.role_id == role_id:
                self._conversations.save(replace(conversation, role_id=role.base.value))
        self._roles.delete(role_id)

    def _find(self, role_id: str) -> Role | None:
        built_in = next((role for role in BUILT_IN_ROLES if role.id == role_id), None)
        return built_in or self._roles.get(role_id)

    def _own(self, role_id: str) -> Role:
        if any(role.id == role_id for role in BUILT_IN_ROLES):
            raise InvalidRequest("Built-in roles can't be changed. Copy one to make your own.")
        role = self._roles.get(role_id)
        if role is None:
            raise RoleNotFound(role_id)
        return role

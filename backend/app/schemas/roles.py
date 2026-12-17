"""Request/response shapes for /api/roles."""

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import MAX_INSTRUCTIONS_LENGTH, MAX_ROLE_NAME_LENGTH
from app.domain.enums import AnswerFormat, RoleBase


class RoleIn(BaseModel):
    """POST and PATCH /api/roles body: a copy of a built-in role with the user's changes."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=MAX_ROLE_NAME_LENGTH)
    base: RoleBase
    instructions: str = Field(default="", max_length=MAX_INSTRUCTIONS_LENGTH)
    answer_format: AnswerFormat | None = None


class RoleOut(BaseModel):
    """A role the user can pick for a chat."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    base: RoleBase
    instructions: str
    answer_format: AnswerFormat | None
    built_in: bool

"""Request/response shapes for /api/folders."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import MAX_FOLDER_NAME_LENGTH, MAX_INSTRUCTIONS_LENGTH


class FolderIn(BaseModel):
    """POST and PATCH /api/folders body."""

    name: str = Field(min_length=1, max_length=MAX_FOLDER_NAME_LENGTH)


class FolderOut(BaseModel):
    """A sidebar folder."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    created_at: datetime
    instructions: str = ""
    default_role_id: str | None = None


class ProjectSettingsIn(BaseModel):
    """PUT /api/folders/{id}/project body: what the project is for and its default role."""

    model_config = ConfigDict(extra="forbid")

    instructions: str = Field(default="", max_length=MAX_INSTRUCTIONS_LENGTH)
    default_role_id: str | None = None

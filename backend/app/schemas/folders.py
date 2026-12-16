"""Request/response shapes for /api/folders."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import MAX_FOLDER_NAME_LENGTH


class FolderIn(BaseModel):
    """POST and PATCH /api/folders body."""

    name: str = Field(min_length=1, max_length=MAX_FOLDER_NAME_LENGTH)


class FolderOut(BaseModel):
    """A sidebar folder."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    created_at: datetime

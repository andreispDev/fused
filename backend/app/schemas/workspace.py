"""Request/response DTOs for a project's folder on this computer and changes to its files."""

from datetime import datetime

from pydantic import BaseModel, Field

from app.core.constants import MAX_CHANGE_FILES, MAX_CHANGE_REQUEST, MAX_WORKSPACE_PATH
from app.domain.enums import FileStatus
from app.domain.workspace import ChangeStatus


class LinkFolderIn(BaseModel):
    """PUT /api/folders/{id}/workspace: the folder's full path."""

    path: str = Field(min_length=1, max_length=MAX_WORKSPACE_PATH)


class WorkspaceOut(BaseModel):
    """The linked folder and how far its reading got."""

    path: str
    linked_at: datetime
    indexed_at: datetime | None
    skipped: int
    total: int
    ready: int
    failed: int


class FolderFileOut(BaseModel):
    """One file of the linked folder."""

    id: str
    path: str  # relative to the folder, with forward slashes
    size_bytes: int
    status: FileStatus
    editable: bool
    error_msg: str | None = None


class ProposeIn(BaseModel):
    """POST /api/folders/{id}/changes: what should change, in which files."""

    request: str = Field(min_length=1, max_length=MAX_CHANGE_REQUEST)
    files: list[str] = Field(min_length=1, max_length=MAX_CHANGE_FILES)


class FileChangeOut(BaseModel):
    """One file's proposed change, as a diff."""

    id: str
    path: str
    status: ChangeStatus
    diff: list[str]
    added: int
    removed: int


class ChangeSetOut(BaseModel):
    """Changes proposed for one request."""

    id: str
    request: str
    summary: str
    created_at: datetime
    changes: list[FileChangeOut]

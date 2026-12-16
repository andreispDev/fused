"""Request/response shapes for /api/files."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.domain.enums import FileStatus


class FileInfo(BaseModel):
    """An uploaded file and its indexing status (the UI polls this)."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    original_name: str
    mime: str
    size_bytes: int
    page_count: int
    chunk_count: int
    status: FileStatus
    error_msg: str | None
    created_at: datetime


class UploadResponse(BaseModel):
    """POST /api/files/upload: indexing continues in the background."""

    file_id: str
    status: FileStatus


class ReindexResponse(BaseModel):
    """POST /api/files/reindex: how many files are being indexed again."""

    queued: int

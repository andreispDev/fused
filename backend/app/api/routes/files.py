"""/api/files: upload (indexing continues in the background) and status polling."""

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Form, UploadFile, status

from app.api.background import ingest_safely
from app.core.constants import UPLOAD_READ_BYTES
from app.core.container import get_file_service, get_ingestion_service
from app.schemas.files import FileInfo, UploadResponse
from app.services.file_service import FileService
from app.services.ingestion_service import IngestionService

router = APIRouter(prefix="/files", tags=["files"])
Files = Annotated[FileService, Depends(get_file_service)]
Ingestion = Annotated[IngestionService, Depends(get_ingestion_service)]


async def _read_pieces(upload: UploadFile) -> AsyncIterator[bytes]:
    while piece := await upload.read(UPLOAD_READ_BYTES):
        yield piece


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile,
    conversation_id: Annotated[str, Form()],
    files: Files,
    ingestion: Ingestion,
    background: BackgroundTasks,
) -> UploadResponse:
    """Attach a file to a conversation; poll GET /api/files/{id} until `ready` or `error`."""
    name, mime = file.filename or "", file.content_type or ""
    info = await files.upload(conversation_id, name, mime, _read_pieces(file))
    background.add_task(ingest_safely, ingestion, info.id)
    return UploadResponse(file_id=info.id, status=info.status)


@router.get("/{file_id}")
def get_file(file_id: str, files: Files) -> FileInfo:
    """A file's status, page count and chunk count."""
    return files.info(file_id)

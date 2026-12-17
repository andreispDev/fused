"""/api/folders/{id}/files: the files a project shares with its Reader chats."""

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Response, UploadFile, status

from app.api.background import ingest_safely
from app.core.constants import UPLOAD_READ_BYTES
from app.core.container import get_file_service, get_folder_service, get_ingestion_service
from app.schemas.files import FileInfo, UploadResponse
from app.services.file_service import FileService
from app.services.folder_service import FolderService
from app.services.ingestion_service import IngestionService

router = APIRouter(prefix="/folders/{folder_id}/files", tags=["project files"])
Files = Annotated[FileService, Depends(get_file_service)]
Folders = Annotated[FolderService, Depends(get_folder_service)]
Ingestion = Annotated[IngestionService, Depends(get_ingestion_service)]


async def _read_pieces(upload: UploadFile) -> AsyncIterator[bytes]:
    while piece := await upload.read(UPLOAD_READ_BYTES):
        yield piece


@router.get("")
def list_project_files(folder_id: str, files: Files, folders: Folders) -> list[FileInfo]:
    """The project's shared files, oldest first."""
    folders.require(folder_id)
    return files.files_of_project(folder_id)


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_project_file(
    folder_id: str,
    file: UploadFile,
    files: Files,
    ingestion: Ingestion,
    background: BackgroundTasks,
) -> UploadResponse:
    """Share a file with the project; poll GET /api/files/{id} until `ready` or `error`."""
    name, mime = file.filename or "", file.content_type or ""
    info = await files.upload_to_project(folder_id, name, mime, _read_pieces(file))
    background.add_task(ingest_safely, ingestion, info.id)
    return UploadResponse(file_id=info.id, status=info.status)


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_project_file(folder_id: str, file_id: str, files: Files) -> Response:
    """Stop sharing a file with the project (deletes it and its index)."""
    await files.remove_from_project(folder_id, file_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

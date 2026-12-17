"""/api/folders: sidebar folders."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_folder_service
from app.schemas.folders import FolderIn, FolderOut, ProjectSettingsIn
from app.services.folder_service import FolderService

router = APIRouter(prefix="/folders", tags=["folders"])
Service = Annotated[FolderService, Depends(get_folder_service)]


@router.get("")
def list_folders(service: Service) -> list[FolderOut]:
    """All folders, in the order they were made."""
    return service.list()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_folder(body: FolderIn, service: Service) -> FolderOut:
    """Make a folder."""
    return service.create(body.name)


@router.patch("/{folder_id}")
def rename_folder(folder_id: str, body: FolderIn, service: Service) -> FolderOut:
    """Rename a folder."""
    return service.rename(folder_id, body.name)


@router.put("/{folder_id}/project")
def set_project(folder_id: str, body: ProjectSettingsIn, service: Service) -> FolderOut:
    """Set the project's instructions and the role its new chats start with."""
    return service.set_project(folder_id, body)


@router.delete("/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_folder(folder_id: str, service: Service) -> Response:
    """Delete a folder and what it remembers; its chats move back to the main list."""
    await service.delete(folder_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

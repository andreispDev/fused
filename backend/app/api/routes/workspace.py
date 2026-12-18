"""/api/folders/{id}/workspace: a project's folder on this computer, read in place."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Response, status

from app.api.background import ingest_safely
from app.core.container import (
    get_change_service,
    get_ingestion_service,
    get_scan_service,
    get_workspace_service,
)
from app.schemas.workspace import FolderFileOut, LinkFolderIn, WorkspaceOut
from app.services.change_service import ChangeService
from app.services.ingestion_service import IngestionService
from app.services.scan_service import ScanService
from app.services.workspace_service import WorkspaceService

router = APIRouter(prefix="/folders/{folder_id}/workspace", tags=["workspace"])
Service = Annotated[WorkspaceService, Depends(get_workspace_service)]
Ingestion = Annotated[IngestionService, Depends(get_ingestion_service)]
Changes = Annotated[ChangeService, Depends(get_change_service)]
Scans = Annotated[ScanService, Depends(get_scan_service)]


async def read_folder(
    service: WorkspaceService, ingestion: IngestionService, folder_id: str
) -> None:
    """Index what changed, one file at a time (also used after a change is applied)."""
    for file_id in await service.sync(folder_id):
        await ingest_safely(ingestion, file_id)


@router.get("")
def get_workspace(folder_id: str, service: Service) -> WorkspaceOut | None:
    """The linked folder and how far its reading got (null if there is none)."""
    return service.status(folder_id)


@router.put("")
async def link_workspace(  # noqa: PLR0913  (FastAPI injects each dependency)
    folder_id: str,
    body: LinkFolderIn,
    service: Service,
    changes: Changes,
    scans: Scans,
    ingestion: Ingestion,
    background: BackgroundTasks,
) -> WorkspaceOut | None:
    """Link a folder; its files are read in the background. Old changes and scans are dropped."""
    await changes.link_folder(folder_id, body.path)
    await scans.forget_project(folder_id)
    background.add_task(read_folder, service, ingestion, folder_id)
    return service.status(folder_id)


@router.post("/sync", status_code=status.HTTP_202_ACCEPTED)
def sync_workspace(
    folder_id: str, service: Service, ingestion: Ingestion, background: BackgroundTasks
) -> Response:
    """Read new and changed files again, in the background."""
    service.root(folder_id)  # WorkspaceNotLinked or FolderRefused now, not in the background
    background.add_task(read_folder, service, ingestion, folder_id)
    return Response(status_code=status.HTTP_202_ACCEPTED)


@router.get("/files")
def list_workspace_files(folder_id: str, service: Service) -> list[FolderFileOut]:
    """The folder's readable files, by path."""
    return service.files(folder_id)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def unlink_workspace(folder_id: str, changes: Changes, scans: Scans) -> Response:
    """Forget the folder, its index, changes and scans. Nothing on disk is deleted."""
    await changes.unlink_folder(folder_id)
    await scans.forget_project(folder_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

"""Changes to a linked folder's files: propose, then approve, reject or undo file by file."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, status

from app.api.routes.workspace import read_folder
from app.core.container import get_change_service, get_ingestion_service, get_workspace_service
from app.schemas.workspace import ChangeSetOut, FileChangeOut, ProposeIn
from app.services.change_service import ChangeService
from app.services.ingestion_service import IngestionService
from app.services.workspace_service import WorkspaceService

router = APIRouter(tags=["changes"])
Changes = Annotated[ChangeService, Depends(get_change_service)]
Workspace = Annotated[WorkspaceService, Depends(get_workspace_service)]
Ingestion = Annotated[IngestionService, Depends(get_ingestion_service)]


@router.get("/folders/{folder_id}/changes")
def list_changes(folder_id: str, changes: Changes) -> list[ChangeSetOut]:
    """The project's proposed and applied changes, newest first."""
    return changes.change_sets(folder_id)


@router.post("/folders/{folder_id}/changes", status_code=status.HTTP_201_CREATED)
async def propose_changes(folder_id: str, body: ProposeIn, changes: Changes) -> ChangeSetOut:
    """Ask the local model for edits. Nothing is written yet."""
    return await changes.propose(folder_id, body.request, body.files)


def _read_again(
    change_id: str, changes: ChangeService, workspace: WorkspaceService,
    ingestion: IngestionService, background: BackgroundTasks,
) -> None:  # fmt: skip
    background.add_task(read_folder, workspace, ingestion, changes.project_of(change_id))


@router.post("/changes/{change_id}/apply")
def apply_change(
    change_id: str,
    changes: Changes,
    workspace: Workspace,
    ingestion: Ingestion,
    background: BackgroundTasks,
) -> FileChangeOut:
    """Write the approved change (the old version is backed up first)."""
    applied = changes.apply(change_id)
    _read_again(change_id, changes, workspace, ingestion, background)
    return applied


@router.post("/changes/{change_id}/reject")
def reject_change(change_id: str, changes: Changes) -> FileChangeOut:
    """Leave the file as it is."""
    return changes.reject(change_id)


@router.post("/changes/{change_id}/undo")
def undo_change(
    change_id: str,
    changes: Changes,
    workspace: Workspace,
    ingestion: Ingestion,
    background: BackgroundTasks,
) -> FileChangeOut:
    """Put the old version of the file back."""
    undone = changes.undo(change_id)
    _read_again(change_id, changes, workspace, ingestion, background)
    return undone

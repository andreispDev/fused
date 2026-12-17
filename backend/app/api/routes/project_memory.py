"""/api/folders/{id}/memory: list, add, edit, pin and forget what a project remembers."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_folder_service, get_project_memory, get_settings_service
from app.core.errors import InvalidRequest
from app.schemas.project_memory import FactIn, FactOut, FactUpdate
from app.services.folder_service import FolderService
from app.services.project_memory import ProjectMemory
from app.services.settings_service import SettingsService

router = APIRouter(prefix="/folders/{folder_id}/memory", tags=["project memory"])
Memory = Annotated[ProjectMemory, Depends(get_project_memory)]
Folders = Annotated[FolderService, Depends(get_folder_service)]
Settings = Annotated[SettingsService, Depends(get_settings_service)]


@router.get("")
def list_facts(folder_id: str, memory: Memory, folders: Folders) -> list[FactOut]:
    """Everything the project remembers, oldest first."""
    folders.require(folder_id)
    return [FactOut.model_validate(fact) for fact in memory.facts_of(folder_id)]


@router.post("", status_code=status.HTTP_201_CREATED)
async def add_fact(
    folder_id: str, body: FactIn, memory: Memory, folders: Folders, settings: Settings
) -> FactOut:
    """Remember a fact typed by the user."""
    folders.require(folder_id)
    fact = await memory.add(folder_id, body.text, settings.get().model.embedding_model)
    if fact is None:
        raise InvalidRequest("The project already knows this, or its memory is full.")
    return FactOut.model_validate(fact)


@router.patch("/{fact_id}")
async def change_fact(
    folder_id: str, fact_id: str, body: FactUpdate, memory: Memory, settings: Settings
) -> FactOut:
    """Edit a fact's text, or pin / unpin it."""
    model = settings.get().model.embedding_model
    fact = await memory.change(folder_id, fact_id, model, text=body.text, pinned=body.pinned)
    return FactOut.model_validate(fact)


@router.delete("/{fact_id}", status_code=status.HTTP_204_NO_CONTENT)
async def forget_fact(folder_id: str, fact_id: str, memory: Memory) -> Response:
    """Forget one fact."""
    await memory.forget(folder_id, [fact_id])
    return Response(status_code=status.HTTP_204_NO_CONTENT)

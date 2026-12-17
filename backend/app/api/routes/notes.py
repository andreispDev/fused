"""Project notes: /api/folders/{id}/notes and /api/notes/{id}."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_note_service
from app.schemas.planner import NoteIn, NoteOut, NoteUpdate
from app.services.note_service import NoteService

router = APIRouter(tags=["notes"])
Service = Annotated[NoteService, Depends(get_note_service)]


@router.get("/folders/{folder_id}/notes")
def list_notes(folder_id: str, service: Service) -> list[NoteOut]:
    """The project's notes, last changed first."""
    return service.list(folder_id)


@router.post("/folders/{folder_id}/notes", status_code=status.HTTP_201_CREATED)
def create_note(folder_id: str, body: NoteIn, service: Service) -> NoteOut:
    """Start a note."""
    return service.create(folder_id, body)


@router.patch("/notes/{note_id}")
def update_note(note_id: str, body: NoteUpdate, service: Service) -> NoteOut:
    """Change a note's title or text."""
    return service.update(note_id, body)


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: str, service: Service) -> Response:
    """Delete a note."""
    service.delete(note_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

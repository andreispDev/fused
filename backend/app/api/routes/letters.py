"""Letters from the rich-text editor: /api/letters."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_letter_service
from app.schemas.documents import LetterIn, LetterOut, LetterUpdate
from app.services.letter_service import LetterService

router = APIRouter(prefix="/letters", tags=["letters"])
Service = Annotated[LetterService, Depends(get_letter_service)]


@router.get("")
def list_letters(service: Service) -> list[LetterOut]:
    """Every letter, last changed first."""
    return service.list()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_letter(body: LetterIn, service: Service) -> LetterOut:
    """Start a letter."""
    return service.create(body)


@router.patch("/{letter_id}")
def update_letter(letter_id: str, body: LetterUpdate, service: Service) -> LetterOut:
    """Change a letter's title or text."""
    return service.update(letter_id, body)


@router.delete("/{letter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_letter(letter_id: str, service: Service) -> Response:
    """Delete a letter."""
    service.delete(letter_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

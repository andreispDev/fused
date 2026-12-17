"""/api/conversations CRUD."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_conversation_service, get_file_service
from app.schemas.conversations import (
    ConversationCreate,
    ConversationDetail,
    ConversationOut,
    ConversationUpdate,
)
from app.services.conversation_service import ConversationService
from app.services.file_service import FileService

router = APIRouter(prefix="/conversations", tags=["conversations"])
Service = Annotated[ConversationService, Depends(get_conversation_service)]
Files = Annotated[FileService, Depends(get_file_service)]


@router.get("")
def list_conversations(service: Service) -> list[ConversationOut]:
    """All conversations, most recent first."""
    return service.list()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_conversations(service: Service) -> Response:
    """Delete every conversation (Settings → Data & Privacy)."""
    await service.delete_all()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_conversation(body: ConversationCreate, service: Service) -> ConversationOut:
    """Start a new conversation."""
    return service.create(body.title, body.folder_id)


@router.get("/{conversation_id}")
def get_conversation(conversation_id: str, service: Service) -> ConversationDetail:
    """One conversation with its messages."""
    return service.detail(conversation_id)


@router.patch("/{conversation_id}")
def update_conversation(
    conversation_id: str, body: ConversationUpdate, service: Service
) -> ConversationOut:
    """Rename, pin/unpin, or move a conversation to a folder (folder_id null = no folder)."""
    return service.update(conversation_id, body)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(conversation_id: str, service: Service) -> Response:
    """Delete a conversation, its messages and its file."""
    await service.delete(conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{conversation_id}/files", status_code=status.HTTP_204_NO_CONTENT)
async def remove_all_files(conversation_id: str, files: Files) -> Response:
    """Remove every file of the chat and go back to General mode."""
    await files.remove_all(conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{conversation_id}/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_file(conversation_id: str, file_id: str, files: Files) -> Response:
    """Remove one file from the chat (General mode again if it was the last)."""
    await files.remove(conversation_id, file_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

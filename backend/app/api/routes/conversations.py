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
    return service.create(body.title)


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


@router.delete("/{conversation_id}/file", status_code=status.HTTP_204_NO_CONTENT)
async def detach_file(conversation_id: str, files: Files) -> Response:
    """Remove the conversation's file and go back to General mode."""
    await files.detach(conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

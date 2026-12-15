"""POST /api/chat (server-sent events: token, sources, done, error)."""

from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.api.sse import sse_response
from app.core.container import get_chat_service
from app.schemas.chat import ChatRequest
from app.services.chat_service import ChatService

router = APIRouter(tags=["chat"])


@router.post("/chat")
async def chat(
    request: ChatRequest, service: Annotated[ChatService, Depends(get_chat_service)]
) -> StreamingResponse:
    """Stream the answer to one message."""
    events = await service.reply(request.conversation_id, request.message)
    return sse_response(events)

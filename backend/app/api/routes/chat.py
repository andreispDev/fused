"""POST /api/chat (server-sent events: token, sources, progress, done, error) and follow-ups."""

from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.api.sse import sse_response
from app.core.container import get_chat_service, get_follow_up_service
from app.schemas.chat import ChatRequest, FollowUpsRequest, FollowUpsResponse
from app.services.chat_service import ChatService
from app.services.follow_up_service import FollowUpService

router = APIRouter(tags=["chat"])


@router.post("/chat")
async def chat(
    request: ChatRequest, service: Annotated[ChatService, Depends(get_chat_service)]
) -> StreamingResponse:
    """Stream the answer to one message."""
    events = await service.reply(request)
    return sse_response(events)


@router.post("/chat/follow-ups")
async def follow_ups(
    request: FollowUpsRequest,
    service: Annotated[FollowUpService, Depends(get_follow_up_service)],
) -> FollowUpsResponse:
    """Three "Ask next" questions for the latest answer."""
    return FollowUpsResponse(questions=await service.suggest(request.conversation_id))

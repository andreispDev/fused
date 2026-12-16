"""GET /api/search: find words in saved chats."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.constants import SEARCH_MAX_CHARS, SEARCH_MIN_CHARS
from app.core.container import get_search_service
from app.schemas.search import SearchResponse
from app.services.search_service import SearchService

router = APIRouter(tags=["search"])


@router.get("/search")
def search_messages(
    service: Annotated[SearchService, Depends(get_search_service)],
    q: Annotated[str, Query(min_length=SEARCH_MIN_CHARS, max_length=SEARCH_MAX_CHARS)],
    conversation_id: str | None = None,
) -> SearchResponse:
    """Messages with every word of `q`; only in one chat when `conversation_id` is given."""
    return service.search(q, conversation_id)

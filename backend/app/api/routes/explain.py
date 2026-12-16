"""POST /api/explain: what a highlighted word or phrase means."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_explain_service
from app.schemas.explain import ExplainIn, ExplainOut
from app.services.explain_service import ExplainService

router = APIRouter(prefix="/explain", tags=["explain"])
Service = Annotated[ExplainService, Depends(get_explain_service)]


@router.post("")
async def explain_term(body: ExplainIn, service: Service) -> ExplainOut:
    """A short explanation in the user's level and language."""
    return await service.explain(body)

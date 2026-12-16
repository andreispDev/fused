"""POST /api/grammar/check."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_grammar_service
from app.schemas.grammar import GrammarCheckIn, GrammarCheckOut
from app.services.grammar_service import GrammarService

router = APIRouter(prefix="/grammar", tags=["grammar"])
Service = Annotated[GrammarService, Depends(get_grammar_service)]


@router.post("/check")
async def check_grammar(body: GrammarCheckIn, service: Service) -> GrammarCheckOut:
    """Corrections for English text, or {enabled: false} for other languages."""
    return await service.check(body.text)

"""POST /api/grammar/check and /api/grammar/rewrite."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_grammar_service, get_rewrite_service
from app.schemas.grammar import GrammarCheckIn, GrammarCheckOut, RewriteIn, RewritesOut
from app.services.grammar_service import GrammarService
from app.services.rewrite_service import RewriteService

router = APIRouter(prefix="/grammar", tags=["grammar"])
Service = Annotated[GrammarService, Depends(get_grammar_service)]
Rewriter = Annotated[RewriteService, Depends(get_rewrite_service)]


@router.post("/check")
async def check_grammar(body: GrammarCheckIn, service: Service) -> GrammarCheckOut:
    """Corrections for English text, or {enabled: false} for other languages."""
    return await service.check(body.text)


@router.post("/rewrite")
async def rewrite_text(body: RewriteIn, service: Rewriter) -> RewritesOut:
    """Fluent, standard and professional versions of English text."""
    return await service.rewrite(body.text)

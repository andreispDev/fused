"""GET /api/models."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_model_service
from app.schemas.models import ModelsResponse
from app.services.model_service import ModelService

router = APIRouter(tags=["models"])


@router.get("/models")
async def list_models(
    service: Annotated[ModelService, Depends(get_model_service)],
) -> ModelsResponse:
    """Models installed in Ollama."""
    return await service.list_models()

"""Word templates: /api/templates (upload, fields, fill)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, UploadFile, status

from app.api.download import download
from app.core.container import get_template_service, get_template_suggester
from app.schemas.documents import (
    FillIn,
    MarkFieldIn,
    SuggestIn,
    SuggestOut,
    TemplateOut,
    TemplateText,
)
from app.services.template_service import TemplateService
from app.services.template_suggester import TemplateSuggester

router = APIRouter(prefix="/templates", tags=["templates"])
Service = Annotated[TemplateService, Depends(get_template_service)]
Suggester = Annotated[TemplateSuggester, Depends(get_template_suggester)]


@router.get("")
def list_templates(service: Service) -> list[TemplateOut]:
    """Every template, newest first."""
    return service.list()


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_template(file: UploadFile, service: Service) -> TemplateOut:
    """Keep a Word file as a template (reads at most one byte past the size limit)."""
    return service.upload(file.filename or "", await file.read(service.max_bytes + 1))


@router.get("/{template_id}/text")
def template_text(template_id: str, service: Service) -> TemplateText:
    """The template's lines, to pick text that should become a field."""
    return service.text(template_id)


@router.post("/{template_id}/fields")
def mark_field(template_id: str, body: MarkFieldIn, service: Service) -> TemplateOut:
    """Turn the given text into {{field}} everywhere it appears."""
    return service.mark(template_id, body.text, body.field)


@router.post("/{template_id}/suggest")
async def suggest_values(template_id: str, body: SuggestIn, suggester: Suggester) -> SuggestOut:
    """The Writer's values for the fields, from what the user wants."""
    return await suggester.suggest(template_id, body.request)


@router.post("/{template_id}/fill")
def fill_template(template_id: str, body: FillIn, service: Service) -> Response:
    """The filled Word file."""
    return download(*service.fill(template_id, body.values))


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(template_id: str, service: Service) -> Response:
    """Delete a template and its file."""
    service.delete(template_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

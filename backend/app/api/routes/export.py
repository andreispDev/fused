"""Save a letter, an answer or its tables as Word or Excel: /api/export."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.api.download import download
from app.core.container import get_export_service
from app.schemas.documents import ExcelExportIn, WordExportIn
from app.services.export_service import ExportService

router = APIRouter(prefix="/export", tags=["export"])
Service = Annotated[ExportService, Depends(get_export_service)]


@router.post("/word")
def export_word(body: WordExportIn, service: Service) -> Response:
    """A Word file of the blocks sent."""
    return download(*service.word(body))


@router.post("/excel")
def export_excel(body: ExcelExportIn, service: Service) -> Response:
    """An Excel file with one sheet per table."""
    return download(*service.excel(body))

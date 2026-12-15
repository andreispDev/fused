"""Background work started by routes. Like the SSE encoder, this is an error boundary."""

import logging

from app.core.constants import INTERNAL_ERROR_MESSAGE
from app.services.ingestion_service import IngestionService

logger = logging.getLogger(__name__)


async def ingest_safely(ingestion: IngestionService, file_id: str) -> None:
    """Index a file; an unexpected crash must not leave it stuck in `parsing` forever."""
    try:
        await ingestion.ingest(file_id)
    except Exception:  # boundary: there is no caller left to report to
        logger.exception("Indexing crashed for file %s", file_id)
        ingestion.mark_failed(file_id, INTERNAL_ERROR_MESSAGE)

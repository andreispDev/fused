"""Background work started by routes. Like the SSE encoder, this is an error boundary."""

import asyncio
import logging

from app.core.constants import INTERNAL_ERROR_MESSAGE
from app.services.file_maintenance import FileMaintenance
from app.services.ingestion_service import IngestionService
from app.services.scan_service import ScanService

logger = logging.getLogger(__name__)


async def ingest_safely(ingestion: IngestionService, file_id: str) -> None:
    """Index a file; an unexpected crash must not leave it stuck in `parsing` forever."""
    try:
        await ingestion.ingest(file_id)
    except Exception:  # boundary: there is no caller left to report to
        logger.exception("Indexing crashed for file %s", file_id)
        ingestion.mark_failed(file_id, INTERNAL_ERROR_MESSAGE)


async def delete_expired_files_forever(maintenance: FileMaintenance, every_seconds: float) -> None:
    """Auto-delete old uploads now and then while the app runs (cancelled at shutdown)."""
    while True:
        try:
            await maintenance.delete_expired()
        except Exception:  # boundary: a failed cleanup must not stop the next one
            logger.exception("Auto-delete of old files failed")
        await asyncio.sleep(every_seconds)


async def scan_safely(scans: ScanService, scan_id: str) -> None:
    """Run a scan; an unexpected crash must not leave it "running" forever."""
    try:
        await scans.run(scan_id)
    except Exception:  # boundary: there is no caller left to report to
        logger.exception("Scan %s crashed", scan_id)
        scans.mark_failed(scan_id, INTERNAL_ERROR_MESSAGE)

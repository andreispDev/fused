"""Jobs on all files: delete everything, delete old files, re-index after a settings change."""

import logging
from dataclasses import replace
from datetime import timedelta

from app.domain.enums import FileStatus
from app.domain.interfaces import ConversationRepository, FileRepository, VectorStore
from app.domain.models import utc_now
from app.services.file_service import FileService
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)


class FileMaintenance:
    """Works on all files at once; one file at a time is FileService."""

    def __init__(
        self,
        files: FileRepository,
        conversations: ConversationRepository,
        file_service: FileService,
        store: VectorStore,
        settings: SettingsService,
    ) -> None:
        self._files = files
        self._conversations = conversations
        self._file_service = file_service
        self._store = store
        self._settings = settings

    async def delete_all(self) -> int:
        """Delete every upload and its index; chats go back to General mode."""
        return await self._delete({record.id for record in self._files.list_all()})

    async def delete_expired(self) -> int:
        """Delete uploads older than the auto-delete setting (0 = never)."""
        days = self._settings.get().document.auto_delete_days
        if days == 0:
            return 0
        cutoff = utc_now() - timedelta(days=days)
        old = {record.id for record in self._files.list_all() if record.created_at < cutoff}
        deleted = await self._delete(old)
        if deleted:
            logger.info("Auto-deleted %d file(s) older than %d day(s)", deleted, days)
        return deleted

    async def reindex_all(self) -> list[str]:
        """Drop the vectors of every indexed file and queue it again (new chunk size or model)."""
        queued: list[str] = []
        for record in self._files.list_all():
            if record.status != FileStatus.READY:
                continue
            await self._store.delete_file(record.id)
            self._files.save(replace(record, status=FileStatus.UPLOADED, chunk_count=0))
            queued.append(record.id)
        return queued

    async def _delete(self, file_ids: set[str]) -> int:
        for conversation in self._conversations.list_recent():
            if conversation.active_file_id in file_ids:
                self._conversations.save(replace(conversation, active_file_id=None))
        for file_id in file_ids:
            await self._file_service.discard(file_id)
        return len(file_ids)

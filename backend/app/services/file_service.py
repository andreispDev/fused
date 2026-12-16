"""Upload, validate, store and detach files. Indexing itself is IngestionService."""

from collections.abc import AsyncIterator
from dataclasses import replace
from pathlib import Path

from app.core.constants import ALLOWED_FILE_TYPES, FILE_SIGNATURES, SIGNATURE_BYTES
from app.core.errors import (
    ConversationNotFound,
    FileContentMismatch,
    FileNotFound,
    FileTooLarge,
    UnsupportedFileType,
)
from app.domain.enums import FileStatus
from app.domain.interfaces import ConversationRepository, FileRepository, VectorStore
from app.domain.models import FileRecord, new_id, utc_now
from app.schemas.files import FileInfo

BYTES_PER_MB = 1024 * 1024


def upload_path(uploads_dir: Path, record: FileRecord) -> Path:
    """Where the bytes of an upload are kept: data/uploads/{file_id}{ext}."""
    return uploads_dir / f"{record.id}{record.extension}"


def validated_extension(filename: str, mime: str) -> str:
    """The lower-case extension, if both it and the browser's MIME type are allowed."""
    extension = Path(filename).suffix.lower()
    base_mime = mime.split(";")[0].strip().lower()
    if base_mime not in ALLOWED_FILE_TYPES.get(extension, ()):
        raise UnsupportedFileType(filename or "this file", sorted(ALLOWED_FILE_TYPES))
    return extension


def content_matches(extension: str, head: bytes) -> bool:
    """True if the file's first bytes fit its type: a known signature, or text with no NUL."""
    signatures = FILE_SIGNATURES.get(extension)
    if signatures is not None:
        return head.startswith(signatures)
    return b"\x00" not in head


class FileService:
    """One active file per conversation; a new upload replaces the old one."""

    def __init__(
        self,
        files: FileRepository,
        conversations: ConversationRepository,
        store: VectorStore,
        uploads_dir: Path,
        max_upload_mb: int,
    ) -> None:
        self._files = files
        self._conversations = conversations
        self._store = store
        self._uploads_dir = uploads_dir
        self._max_upload_mb = max_upload_mb

    async def upload(
        self, conversation_id: str, filename: str, mime: str, content: AsyncIterator[bytes]
    ) -> FileInfo:
        """Save the upload and attach it to the conversation (status `uploaded`)."""
        conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFound(conversation_id)
        extension = validated_extension(filename, mime)
        record = FileRecord(
            id=new_id(),
            original_name=Path(filename).name,
            extension=extension,
            mime=mime,
            size_bytes=0,
            status=FileStatus.UPLOADED,
            created_at=utc_now(),
        )
        path = upload_path(self._uploads_dir, record)
        size = await self._write(path, content)
        self._check_content(path, record)
        saved = self._files.save(replace(record, size_bytes=size))
        if conversation.active_file_id:
            await self.discard(conversation.active_file_id)
        self._conversations.save(replace(conversation, active_file_id=saved.id))
        return FileInfo.model_validate(saved)

    def info(self, file_id: str) -> FileInfo:
        """A file's record, or FileNotFound."""
        record = self._files.get(file_id)
        if record is None:
            raise FileNotFound(file_id)
        return FileInfo.model_validate(record)

    def info_or_none(self, file_id: str | None) -> FileInfo | None:
        """A file's record, or None if there is no such file."""
        record = self._files.get(file_id) if file_id else None
        return FileInfo.model_validate(record) if record else None

    async def detach(self, conversation_id: str) -> None:
        """Back to General mode: remove the conversation's file and its index."""
        conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFound(conversation_id)
        if conversation.active_file_id:
            await self.discard(conversation.active_file_id)
            self._conversations.save(replace(conversation, active_file_id=None))

    async def discard(self, file_id: str) -> None:
        """Delete a file everywhere: vectors, bytes on disk, record."""
        record = self._files.get(file_id)
        await self._store.delete_file(file_id)
        if record:
            upload_path(self._uploads_dir, record).unlink(missing_ok=True)
        self._files.delete(file_id)

    def _check_content(self, path: Path, record: FileRecord) -> None:
        """Refuse (and delete) a file whose bytes don't match its extension."""
        with path.open("rb") as file:
            head = file.read(SIGNATURE_BYTES)
        if not content_matches(record.extension, head):
            path.unlink(missing_ok=True)
            raise FileContentMismatch(record.original_name)

    async def _write(self, path: Path, content: AsyncIterator[bytes]) -> int:
        """Stream to disk, stopping as soon as the size limit is passed."""
        max_bytes = self._max_upload_mb * BYTES_PER_MB
        path.parent.mkdir(parents=True, exist_ok=True)
        size = 0
        with path.open("wb") as out:
            async for piece in content:
                size += len(piece)
                if size > max_bytes:
                    break
                out.write(piece)
        if size > max_bytes:
            path.unlink(missing_ok=True)
            raise FileTooLarge(self._max_upload_mb)
        return size

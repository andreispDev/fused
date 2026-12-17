"""Upload, validate, store and detach chat and project files (indexing: IngestionService)."""

import hashlib
from collections.abc import AsyncIterator
from dataclasses import dataclass, replace
from pathlib import Path

from app.core.constants import ALLOWED_FILE_TYPES, FILE_SIGNATURES, SIGNATURE_BYTES
from app.core.errors import (
    ChatFilesTooLarge,
    ConversationNotFound,
    FileAlreadyAdded,
    FileContentMismatch,
    FileNotFound,
    FileTooLarge,
    FolderNotFound,
    UnsupportedFileType,
)
from app.domain.enums import FileStatus
from app.domain.interfaces import (
    ConversationRepository,
    FileRepository,
    FolderRepository,
    VectorStore,
)
from app.domain.models import FileRecord, new_id, utc_now
from app.schemas.files import FileInfo
from app.services.settings_service import SettingsService
from app.services.text_edits import is_editable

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


@dataclass(frozen=True)
class UploadStorage:
    """Where uploads are kept on disk, and the size limit of one file."""

    folder: Path
    max_upload_mb: int


@dataclass(frozen=True)
class _Written:
    size: int
    sha256: str


class FileService:
    """A chat (or a project) holds many files: each upload is added, never replacing another."""

    def __init__(  # noqa: PLR0913  (both owners of files, the index, settings and the disk)
        self,
        files: FileRepository,
        conversations: ConversationRepository,
        folders: FolderRepository,
        store: VectorStore,
        settings: SettingsService,
        storage: UploadStorage,
    ) -> None:
        self._files = files
        self._conversations = conversations
        self._folders = folders
        self._store = store
        self._settings = settings
        self._storage = storage

    async def upload(
        self, conversation_id: str, filename: str, mime: str, content: AsyncIterator[bytes]
    ) -> FileInfo:
        """Save the upload and add it to the chat (status `uploaded`: waiting to be read)."""
        if self._conversations.get(conversation_id) is None:
            raise ConversationNotFound(conversation_id)
        return await self._add(filename, mime, content, conversation_id=conversation_id)

    async def upload_to_project(
        self, project_id: str, filename: str, mime: str, content: AsyncIterator[bytes]
    ) -> FileInfo:
        """Save the upload as a file every Reader chat of the project answers from."""
        if self._folders.get(project_id) is None:
            raise FolderNotFound(project_id)
        return await self._add(filename, mime, content, project_id=project_id)

    async def _add(
        self,
        filename: str,
        mime: str,
        content: AsyncIterator[bytes],
        *,
        conversation_id: str | None = None,
        project_id: str | None = None,
    ) -> FileInfo:
        record = FileRecord(
            id=new_id(),
            conversation_id=conversation_id,
            project_id=project_id,
            original_name=Path(filename).name,
            extension=validated_extension(filename, mime),
            mime=mime,
            size_bytes=0,
            status=FileStatus.UPLOADED,
            created_at=utc_now(),
        )
        path = upload_path(self._storage.folder, record)
        written = await self._write(path, content)
        self._check_content(path, record)
        record = replace(record, size_bytes=written.size, content_hash=written.sha256)
        self._check_fits_chat(path, record)
        return FileInfo.model_validate(self._files.save(record))

    def info(self, file_id: str) -> FileInfo:
        """A file's record, or FileNotFound."""
        record = self._files.get(file_id)
        if record is None:
            raise FileNotFound(file_id)
        return FileInfo.model_validate(record)

    def files_of(self, conversation_id: str) -> list[FileInfo]:
        """A chat's files, in the order they were added."""
        records = self._files.list_for_conversation(conversation_id)
        return [FileInfo.model_validate(record) for record in records]

    def files_of_project(self, project_id: str) -> list[FileInfo]:
        """A project's shared uploads, in the order they were added (not its linked folder's)."""
        records = self._files.list_for_project(project_id)
        return [FileInfo.model_validate(r) for r in records if not r.folder_path]

    def folder_files_of(self, project_id: str) -> list[FileInfo]:
        """The indexed files of the project's linked folder."""
        records = self._files.list_for_project(project_id)
        return [FileInfo.model_validate(r) for r in records if r.folder_path]

    def line_files_of(self, project_id: str) -> frozenset[str]:
        """Linked-folder text files: their sources are lines, not pages."""
        records = self._files.list_for_project(project_id)
        return frozenset(r.id for r in records if r.folder_path and is_editable(r.original_name))

    async def remove_from_project(self, project_id: str, file_id: str) -> None:
        """Remove one shared file from a project (its bytes and index too)."""
        record = self._files.get(file_id)
        if record is None or record.project_id != project_id:
            raise FileNotFound(file_id)
        await self.discard(file_id)

    async def forget_project(self, project_id: str) -> None:
        """Remove every shared file of a project (the project is being deleted)."""
        for record in self._files.list_for_project(project_id):
            await self.discard(record.id)

    async def remove(self, conversation_id: str, file_id: str) -> None:
        """Remove one file from a chat (its bytes and index too)."""
        record = self._files.get(file_id)
        if record is None or record.conversation_id != conversation_id:
            raise FileNotFound(file_id)
        await self.discard(file_id)

    async def remove_all(self, conversation_id: str) -> None:
        """Remove every file of a chat: back to General mode."""
        if self._conversations.get(conversation_id) is None:
            raise ConversationNotFound(conversation_id)
        for record in self._files.list_for_conversation(conversation_id):
            await self.discard(record.id)

    async def discard(self, file_id: str) -> None:
        """Delete a file everywhere: vectors, bytes on disk, record."""
        record = self._files.get(file_id)
        await self._store.delete_file(file_id)
        if record:
            upload_path(self._storage.folder, record).unlink(missing_ok=True)
        self._files.delete(file_id)

    def _check_fits_chat(self, path: Path, record: FileRecord) -> None:
        """Refuse (and delete) a file its owner already has, or one past the total size limit."""
        if record.project_id is not None:
            others = self._files.list_for_project(record.project_id)
        else:
            others = self._files.list_for_conversation(record.conversation_id or "")
        error: Exception | None = None
        if any(other.content_hash == record.content_hash for other in others):
            error = FileAlreadyAdded(record.original_name)
        max_mb = self._settings.get().document.max_chat_files_mb
        total = record.size_bytes + sum(other.size_bytes for other in others)
        if error is None and total > max_mb * BYTES_PER_MB:
            error = ChatFilesTooLarge(max_mb)
        if error is not None:
            path.unlink(missing_ok=True)
            raise error

    def _check_content(self, path: Path, record: FileRecord) -> None:
        """Refuse (and delete) a file whose bytes don't match its extension."""
        with path.open("rb") as file:
            head = file.read(SIGNATURE_BYTES)
        if not content_matches(record.extension, head):
            path.unlink(missing_ok=True)
            raise FileContentMismatch(record.original_name)

    async def _write(self, path: Path, content: AsyncIterator[bytes]) -> _Written:
        """Stream to disk (hashing as it goes), stopping as soon as the size limit is passed."""
        max_mb = self._storage.max_upload_mb
        path.parent.mkdir(parents=True, exist_ok=True)
        size, digest = 0, hashlib.sha256()
        with path.open("wb") as out:
            async for piece in content:
                size += len(piece)
                if size > max_mb * BYTES_PER_MB:
                    break
                digest.update(piece)
                out.write(piece)
        if size > max_mb * BYTES_PER_MB:
            path.unlink(missing_ok=True)
            raise FileTooLarge(max_mb)
        return _Written(size, digest.hexdigest())

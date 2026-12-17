"""A project's folder on this computer: link it, read it (indexing only what changed), unlink."""

from dataclasses import replace
from pathlib import Path, PurePosixPath

from app.core.constants import ALLOWED_FILE_TYPES
from app.core.errors import FolderNotFound, WorkspaceNotLinked
from app.domain.enums import FileStatus
from app.domain.interfaces import FileRepository, FolderRepository, VectorStore
from app.domain.models import FileRecord, new_id, utc_now
from app.domain.workspace import FolderAccess, FolderEntry, LinkedFolder, LinkedFolderRepository
from app.schemas.workspace import FolderFileOut, WorkspaceOut
from app.services.text_edits import is_editable


def _stamp(entry: FolderEntry) -> str:
    """Size and modified time: a file is read again only when one of them changes."""
    return f"{entry.size}:{entry.modified_ns}"


class WorkspaceService:
    """Files are read in place, never copied. Their index is stored like shared project files."""

    def __init__(
        self,
        links: LinkedFolderRepository,
        access: FolderAccess,
        files: FileRepository,
        store: VectorStore,
        projects: FolderRepository,
    ) -> None:
        self._links = links
        self._access = access
        self._files = files
        self._store = store
        self._projects = projects

    def status(self, project_id: str) -> WorkspaceOut | None:
        """The linked folder and its counts, or None if there is none."""
        link = self._links.get(self._project(project_id))
        if link is None:
            return None
        records = self._records(project_id)
        count = [record.status for record in records].count
        return WorkspaceOut(
            path=link.path,
            linked_at=link.linked_at,
            indexed_at=link.indexed_at,
            skipped=link.skipped,
            total=len(records),
            ready=count(FileStatus.READY),
            failed=count(FileStatus.ERROR),
        )

    async def link(self, project_id: str, path: str) -> bool:
        """Link a folder (FolderRefused if the app may not open it). True if it replaced another."""
        root = self._access.check_root(path)
        current = self._links.get(self._project(project_id))
        if current is not None and current.path == str(root):
            return False
        if current is not None:
            await self._drop_index(project_id)
        self._links.save(LinkedFolder(project_id, str(root), utc_now()))
        return current is not None

    async def sync(self, project_id: str) -> list[str]:
        """Index new and changed files, drop deleted ones; the ids to read, in order."""
        link, root = self._link(project_id), self.root(project_id)
        entries, skipped = self._access.list_files(root)
        known = {record.folder_path: record for record in self._records(project_id)}
        queued: list[str] = []
        for entry in entries:
            path = str(root / entry.relative)
            record = known.pop(path, None)
            if record is None or record.folder_stamp != _stamp(entry):
                queued.append(await self._queue(project_id, path, entry, record))
        for gone in known.values():
            await self._discard(gone.id)
        self._links.save(replace(link, indexed_at=utc_now(), skipped=skipped))
        return queued

    def files(self, project_id: str) -> list[FolderFileOut]:
        """The folder's files, by path."""
        self._link(project_id)
        records = sorted(self._records(project_id), key=lambda r: r.original_name)
        return [
            FolderFileOut(
                id=r.id,
                path=r.original_name,
                size_bytes=r.size_bytes,
                status=r.status,
                editable=is_editable(r.original_name),
                error_msg=r.error_msg,
            )
            for r in records
        ]

    def root(self, project_id: str) -> Path:
        """The linked folder, checked again (it may have moved), or WorkspaceNotLinked."""
        return self._access.check_root(self._link(project_id).path)

    async def unlink(self, project_id: str) -> None:
        """Forget the folder and its index. The files on disk are not touched."""
        self._link(project_id)
        await self.forget_project(project_id)

    async def forget_project(self, project_id: str) -> None:
        """The project is being deleted: drop the link and the index."""
        await self._drop_index(project_id)
        self._links.delete(project_id)

    async def _queue(
        self, project_id: str, path: str, entry: FolderEntry, old: FileRecord | None
    ) -> str:
        if old is not None:
            await self._store.delete_file(old.id)  # changed on disk: read it again
        extension = PurePosixPath(entry.relative).suffix.lower()
        record = old or FileRecord(
            id=new_id(),
            original_name=entry.relative,
            extension=extension,
            mime=ALLOWED_FILE_TYPES.get(extension, ("text/plain",))[0] or "text/plain",
            size_bytes=entry.size,
            status=FileStatus.UPLOADED,
            created_at=utc_now(),
            project_id=project_id,
            folder_path=path,
        )
        updated = replace(
            record,
            size_bytes=entry.size,
            status=FileStatus.UPLOADED,
            chunk_count=0,
            error_msg=None,
            folder_stamp=_stamp(entry),
        )
        return self._files.save(updated).id

    async def _drop_index(self, project_id: str) -> None:
        for record in self._records(project_id):
            await self._discard(record.id)

    async def _discard(self, file_id: str) -> None:
        await self._store.delete_file(file_id)
        self._files.delete(file_id)  # only the index: the file on disk stays

    def _records(self, project_id: str) -> list[FileRecord]:
        return [r for r in self._files.list_for_project(project_id) if r.folder_path]

    def _link(self, project_id: str) -> LinkedFolder:
        link = self._links.get(self._project(project_id))
        if link is None:
            raise WorkspaceNotLinked()
        return link

    def _project(self, project_id: str) -> str:
        if self._projects.get(project_id) is None:
            raise FolderNotFound(project_id)
        return project_id

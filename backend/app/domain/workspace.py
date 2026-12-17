"""A folder on this computer linked to a project, and edits to its files (pure Python)."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from pathlib import Path
from typing import Protocol


class ChangeStatus(StrEnum):
    """Where one proposed file change stands."""

    PROPOSED = "proposed"
    APPLIED = "applied"
    REJECTED = "rejected"
    UNDONE = "undone"


@dataclass(frozen=True)
class LinkedFolder:
    """The folder a project reads from (one per project)."""

    project_id: str
    path: str  # absolute, as resolved when it was linked
    linked_at: datetime
    indexed_at: datetime | None = None
    skipped: int = 0  # files left out (too big, binary, secrets, over the limit)


@dataclass(frozen=True)
class FolderEntry:
    """A file the folder index may read."""

    relative: str  # with forward slashes: src/app.py
    size: int
    modified_ns: int


@dataclass(frozen=True)
class Edit:
    """Replace `find` (found exactly once) with `replace`."""

    find: str
    replace: str


@dataclass(frozen=True)
class FileChange:
    """A proposed change to one file: its new text, and what it was before."""

    id: str
    change_set_id: str
    relative: str
    before_sha256: str  # the file must still be like this when the change is applied
    before_text: str
    after_text: str
    status: ChangeStatus = ChangeStatus.PROPOSED
    after_sha256: str = ""  # set when applied; undo only if the file is still like this


@dataclass(frozen=True)
class ChangeSet:
    """Changes the AI proposed for one request, approved or rejected file by file."""

    id: str
    project_id: str
    request: str
    summary: str
    created_at: datetime
    changes: tuple[FileChange, ...] = ()


class FolderAccess(Protocol):
    """Reads and writes only inside a folder the user linked; refuses everything else."""

    def check_root(self, path: str) -> Path: ...

    def list_files(self, root: Path) -> tuple[list[FolderEntry], int]: ...

    def read_text(self, root: Path, relative: str) -> str: ...

    def read_bytes(self, root: Path, relative: str) -> bytes: ...

    def write_bytes(self, root: Path, relative: str, data: bytes) -> None: ...


class LinkedFolderRepository(Protocol):
    """Which folder each project reads from."""

    def get(self, project_id: str) -> LinkedFolder | None: ...

    def save(self, folder: LinkedFolder) -> LinkedFolder: ...

    def delete(self, project_id: str) -> bool: ...


class ChangeSetRepository(Protocol):
    """Proposed and applied change sets (file text sealed like chat text)."""

    def list_for_project(self, project_id: str) -> list[ChangeSet]: ...

    def get(self, change_set_id: str) -> ChangeSet | None: ...

    def get_change(self, change_id: str) -> FileChange | None: ...

    def save(self, change_set: ChangeSet) -> ChangeSet: ...

    def save_change(self, change: FileChange) -> FileChange: ...

    def delete_for_project(self, project_id: str) -> list[str]: ...

    def delete_all(self) -> list[str]: ...

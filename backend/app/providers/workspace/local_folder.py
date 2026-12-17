"""Implements FolderAccess on this computer's disk. Every path is checked before use."""

import os
from fnmatch import fnmatchcase
from pathlib import Path

from app.core.constants import (
    GITIGNORE_NAME,
    WORKSPACE_EXTENSIONS,
    WORKSPACE_MAX_FILE_BYTES,
    WORKSPACE_MAX_FILES,
    WORKSPACE_SECRET_NAMES,
    WORKSPACE_SKIP_DIRS,
)
from app.core.errors import FolderRefused, PathRefused
from app.domain.workspace import FolderEntry
from app.providers.workspace.ignore_rules import IgnoreRules

_SYSTEM_VARIABLES = ("SystemRoot", "ProgramFiles", "ProgramFiles(x86)", "ProgramData", "APPDATA")


def is_secret(name: str) -> bool:
    """Key, password and token files are never read."""
    return any(fnmatchcase(name.lower(), pattern) for pattern in WORKSPACE_SECRET_NAMES)


def _within(path: Path, folder: Path) -> bool:
    return path == folder or path.is_relative_to(folder)


class LocalFolder:
    """Refuses system folders, `..`, links out of the folder, secrets and big files."""

    def __init__(self, app_data: Path) -> None:
        self._app_data = app_data.resolve()  # skipped inside a linked folder, refused as one
        names = (*_SYSTEM_VARIABLES, "LOCALAPPDATA")
        self._system = [Path(v).resolve() for name in names if (v := os.environ.get(name))]
        home = Path.home().resolve()
        self._broad = [home, home.parent]  # the home folder and the folder of all users

    def check_root(self, path: str) -> Path:
        """The folder as an absolute path, or FolderRefused saying why."""
        if ".." in Path(path).parts:
            raise FolderRefused("Use the folder's full path, without '..'.")
        root = Path(path).expanduser().resolve()
        if not root.is_dir():
            raise FolderRefused("That folder doesn't exist on this computer.")
        if root == Path(root.anchor) or any(_within(broad, root) for broad in self._broad):
            raise FolderRefused("Pick a project folder, not a whole drive or your home folder.")
        if any(_within(root, folder) or _within(folder, root) for folder in self._system):
            raise FolderRefused("System folders can't be opened.")
        if _within(root, self._app_data):
            raise FolderRefused("The app's own data folder can't be opened.")
        return root

    def list_files(self, root: Path) -> tuple[list[FolderEntry], int]:
        """Readable files (sorted), and how many were left out."""
        rules = IgnoreRules(self._gitignore(root))
        entries: list[FolderEntry] = []
        skipped = 0
        for folder, dirs, names in os.walk(root):
            base = Path(folder)
            dirs[:] = sorted(d for d in dirs if self._keep_dir(root, base / d, rules))
            for name in sorted(names):
                entry = self._entry(root, base / name, rules)
                if entry is None or len(entries) >= WORKSPACE_MAX_FILES:
                    skipped += 1
                else:
                    entries.append(entry)
        return entries, skipped

    def read_bytes(self, root: Path, relative: str) -> bytes:
        """A file's bytes, after the path checks."""
        return self.resolve(root, relative).read_bytes()

    def read_text(self, root: Path, relative: str) -> str:
        """A file's text (UTF-8; undecodable bytes are replaced)."""
        return self.read_bytes(root, relative).decode("utf-8", errors="replace")

    def write_bytes(self, root: Path, relative: str, data: bytes) -> None:
        """Replace a file in one step: a half-written file is never left behind."""
        path = self.resolve(root, relative)
        temporary = path.with_name(f".{path.name}.tot-write")
        temporary.write_bytes(data)
        os.replace(temporary, path)

    def resolve(self, root: Path, relative: str) -> Path:
        """The real path of a file inside the folder, or PathRefused."""
        parts = Path(relative).parts
        if not relative or Path(relative).is_absolute() or ".." in parts:
            raise PathRefused(f"'{relative}' is not a path inside the linked folder.")
        if any(part in WORKSPACE_SKIP_DIRS for part in parts) or is_secret(Path(relative).name):
            raise PathRefused(f"'{relative}' is a file the app never opens.")
        path = (root / relative).resolve()
        if _within(path, self._app_data):
            raise PathRefused(f"'{relative}' is in the app's own data folder.")
        if not path.is_relative_to(root) or not path.is_file():
            raise PathRefused(f"'{relative}' is not a file inside the linked folder.")
        return path

    @staticmethod
    def _gitignore(root: Path) -> str:
        path = root / GITIGNORE_NAME
        return path.read_text(encoding="utf-8", errors="replace") if path.is_file() else ""

    @staticmethod
    def _relative(root: Path, path: Path) -> str:
        return path.relative_to(root).as_posix()

    def _keep_dir(self, root: Path, path: Path, rules: IgnoreRules) -> bool:
        if path.name in WORKSPACE_SKIP_DIRS or path.is_symlink() or path == self._app_data:
            return False  # a linked folder could lead anywhere on the disk
        return not rules.ignored(self._relative(root, path), is_dir=True)

    def _entry(self, root: Path, path: Path, rules: IgnoreRules) -> FolderEntry | None:
        relative = self._relative(root, path)
        if path.is_symlink() or is_secret(path.name) or rules.ignored(relative, is_dir=False):
            return None
        if path.suffix.lower() not in WORKSPACE_EXTENSIONS:
            return None
        stat = path.stat()
        if stat.st_size == 0 or stat.st_size > WORKSPACE_MAX_FILE_BYTES:
            return None
        return FolderEntry(relative, stat.st_size, stat.st_mtime_ns)

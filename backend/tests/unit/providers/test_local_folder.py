"""The folder checks: what may be opened, listed, read and written."""

import os
from pathlib import Path

import pytest

from app.core.errors import FolderRefused, PathRefused
from app.providers.workspace.local_folder import LocalFolder


@pytest.fixture
def folder(tmp_path_factory: pytest.TempPathFactory, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.delenv("LOCALAPPDATA", raising=False)  # pytest's temp folders live inside it
    root = tmp_path_factory.mktemp("project")
    (root / "src").mkdir()
    (root / "src" / "app.py").write_text("print('hi')\n")
    (root / "README.md").write_text("# Shop\n")
    (root / "node_modules").mkdir()
    (root / "node_modules" / "lib.js").write_text("x")
    (root / ".env").write_text("TOKEN=abc")
    (root / "photo.png").write_bytes(b"\x89PNG")
    (root / "empty.txt").write_text("")
    (root / "debug.log").write_text("log")
    (root / ".gitignore").write_text("*.log\n")
    return root


def access(tmp_path: Path) -> LocalFolder:
    return LocalFolder(app_data=tmp_path / "data")


def test_only_readable_files_are_listed(folder: Path, tmp_path: Path) -> None:
    entries, skipped = access(tmp_path).list_files(folder)

    assert [entry.relative for entry in entries] == ["README.md", "src/app.py"]
    assert skipped == 5  # .env, photo, empty, the ignored log, .gitignore itself


@pytest.mark.parametrize("relative", ["../x.py", ".env", "node_modules/lib.js", "missing.py"])
def test_paths_outside_or_secret_are_refused(folder: Path, tmp_path: Path, relative: str) -> None:
    with pytest.raises(PathRefused):
        access(tmp_path).read_bytes(folder, relative)


def test_an_absolute_path_is_refused(folder: Path, tmp_path: Path) -> None:
    with pytest.raises(PathRefused):
        access(tmp_path).read_bytes(folder, str(folder / "README.md"))


def test_writing_replaces_the_file(folder: Path, tmp_path: Path) -> None:
    access(tmp_path).write_bytes(folder, "src/app.py", b"print('bye')\n")

    assert (folder / "src" / "app.py").read_bytes() == b"print('bye')\n"
    assert sorted(p.name for p in (folder / "src").iterdir()) == ["app.py"]


def test_broad_and_system_folders_are_refused(tmp_path: Path) -> None:
    folder_access = access(tmp_path)
    refused = [Path.home(), Path.home().parent, Path(Path.home().anchor), tmp_path / "data"]
    system = os.environ.get("SYSTEMROOT")
    refused += [Path(system)] if system else []
    (tmp_path / "data").mkdir()
    for path in refused:
        with pytest.raises(FolderRefused):
            folder_access.check_root(str(path))


def test_missing_folders_and_dot_dot_are_refused(folder: Path, tmp_path: Path) -> None:
    with pytest.raises(FolderRefused):
        access(tmp_path).check_root(str(folder / "nope"))
    with pytest.raises(FolderRefused):
        access(tmp_path).check_root(str(folder / "src" / ".." / "src"))

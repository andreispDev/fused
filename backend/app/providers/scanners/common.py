"""Helpers every scanner adapter uses: run a program, turn its paths into folder paths."""

import ctypes
import subprocess
import sys
from pathlib import Path, PurePosixPath

from app.core.constants import SCAN_TOOL_TIMEOUT_SECONDS, WORKSPACE_SKIP_DIRS
from app.core.errors import ScannerFailed

# The desktop app has no console: without this, every scan would flash a black window.
_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0) if sys.platform == "win32" else 0


def _undo_frozen_dll_directory() -> None:
    """The desktop build's launcher points Windows' DLL search at its own folder, and child
    programs inherit that: a scanner written in Python would load the app's Python DLL and hang.
    """
    if sys.platform == "win32" and getattr(sys, "frozen", False):
        ctypes.windll.kernel32.SetDllDirectoryW(None)


def run_tool(
    args: list[str], ok_codes: tuple[int, ...], env: dict[str, str] | None = None
) -> subprocess.CompletedProcess[str]:
    """Run a scanner (blocking: call it in a worker thread); ScannerFailed on a bad exit code."""
    _undo_frozen_dll_directory()
    try:
        done = subprocess.run(  # noqa: S603  (fixed program, arguments are paths we checked)
            args,
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=SCAN_TOOL_TIMEOUT_SECONDS,
            env=env,
            creationflags=_NO_WINDOW,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise ScannerFailed(f"{Path(args[0]).stem} could not run: {exc}") from exc
    if done.returncode not in ok_codes:
        last = (done.stderr or done.stdout).strip().splitlines()[-1:] or ["no output"]
        raise ScannerFailed(f"{Path(args[0]).stem} stopped with an error: {last[0][:300]}")
    return done


def folder_path(root: Path, reported: str) -> str | None:
    """A scanner's path as a folder path; None if it is outside or in a skipped folder."""
    path = Path(reported)
    absolute = path if path.is_absolute() else root / path
    try:
        relative = PurePosixPath(absolute.resolve().relative_to(root).as_posix())
    except ValueError:
        return None
    return None if any(part in WORKSPACE_SKIP_DIRS for part in relative.parts) else str(relative)

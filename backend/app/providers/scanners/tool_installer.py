"""Downloads gitleaks and OSV-Scanner: fixed versions, used only if their SHA-256 matches."""

import hashlib
import io
import zipfile
from pathlib import Path

import httpx

from app.core.constants import (
    GITLEAKS_DOWNLOAD,
    MAX_TOOL_DOWNLOAD_BYTES,
    OSV_SCANNER_DOWNLOAD,
    TOOL_DOWNLOAD_TIMEOUT_SECONDS,
)
from app.core.errors import DownloadFailed

GITLEAKS_EXE = "gitleaks.exe"
OSV_SCANNER_EXE = "osv-scanner.exe"


class GitHubToolInstaller:
    """Implements ToolInstaller. Programs go to the app's own tools folder."""

    def __init__(self, folder: Path) -> None:
        self._folder = folder
        self._tools = {
            GITLEAKS_EXE: GITLEAKS_DOWNLOAD,
            OSV_SCANNER_EXE: OSV_SCANNER_DOWNLOAD,
        }

    def path_of(self, program: str) -> Path:
        """Where a program is (or will be) kept."""
        return self._folder / program

    def missing_tools(self) -> list[str]:
        """Programs not downloaded yet."""
        return [name for name in self._tools if not self.path_of(name).is_file()]

    async def install(self) -> list[str]:
        """Download what is missing; the names installed."""
        installed = []
        for program in self.missing_tools():
            url, sha256 = self._tools[program]
            data = await self._download(url)
            if hashlib.sha256(data).hexdigest() != sha256:
                raise DownloadFailed(f"{program} didn't match its checksum, so it wasn't kept.")
            self._keep(program, self._unpack(program, url, data))
            installed.append(program)
        return installed

    @staticmethod
    async def _download(url: str) -> bytes:
        timeout = httpx.Timeout(TOOL_DOWNLOAD_TIMEOUT_SECONDS)
        try:
            async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
                response = await client.get(url)
                response.raise_for_status()
        except httpx.HTTPError as exc:
            raise DownloadFailed(f"The download failed: {exc}") from exc
        if len(response.content) > MAX_TOOL_DOWNLOAD_BYTES:
            raise DownloadFailed("The download was bigger than expected, so it wasn't kept.")
        return response.content

    @staticmethod
    def _unpack(program: str, url: str, data: bytes) -> bytes:
        if not url.endswith(".zip"):
            return data
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            return archive.read(program)  # only this one member, never a path from the archive

    def _keep(self, program: str, data: bytes) -> None:
        self._folder.mkdir(parents=True, exist_ok=True)
        partial = self.path_of(program).with_suffix(".part")
        partial.write_bytes(data)
        partial.replace(self.path_of(program))

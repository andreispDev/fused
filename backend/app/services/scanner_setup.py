"""Which scanners are ready, getting the missing programs, and updating security data."""

from collections.abc import Sequence

from app.domain.scanning import Scanner, SecurityDataSource, ToolInstaller
from app.schemas.scans import ScannerOut, ScannersOut
from app.services.job_queue import JobQueue
from app.services.workspace_service import WorkspaceService

PURPOSES = {
    "Bandit": "Risky Python code",
    "Semgrep": "Risky code in many languages",
    "gitleaks": "Passwords, keys and tokens left in files",
    "OSV-Scanner": "Packages with known vulnerabilities",
}


class ScannerSetup:
    """Downloads happen only when the user presses a button; scans themselves are offline."""

    def __init__(
        self,
        scanners: Sequence[Scanner],
        data: Sequence[SecurityDataSource],
        installer: ToolInstaller,
        workspace: WorkspaceService,
        queue: JobQueue,
    ) -> None:
        self._scanners = scanners
        self._data = data
        self._installer = installer
        self._workspace = workspace
        self._queue = queue

    def status(self) -> ScannersOut:
        """Every scanner, ready or not (and why)."""
        scanners = [
            ScannerOut(
                name=s.name,
                purpose=PURPOSES.get(s.name, ""),
                ready=s.missing() is None,
                missing=s.missing(),
            )
            for s in self._scanners
        ]
        return ScannersOut(scanners=scanners, can_download=bool(self._installer.missing_tools()))

    async def install(self) -> ScannersOut:
        """Download the missing programs (fixed versions, checksums checked)."""
        await self._installer.install()
        return self.status()

    async def update_data(self, project_id: str) -> ScannersOut:
        """Download rules and the vulnerability lists for the kinds of packages the folder uses."""
        root = self._workspace.root(project_id)
        async with self._queue.turn():
            for source in self._data:
                if source.can_update():
                    await source.update(root)
        return self.status()

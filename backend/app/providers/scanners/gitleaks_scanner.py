"""gitleaks: passwords, keys and tokens left in files. The secret itself is never kept."""

import asyncio
import json
import tempfile
from pathlib import Path

from app.core.constants import WORKSPACE_MAX_FILE_BYTES
from app.core.errors import ScannerFailed
from app.domain.scanning import RawFinding, Severity
from app.providers.scanners.common import folder_path, run_tool

_FOUND = 1  # gitleaks' exit code when it found something


class GitleaksScanner:
    """Implements Scanner with the downloaded gitleaks program."""

    name = "gitleaks"

    def __init__(self, program: Path) -> None:
        self._program = program

    def missing(self) -> str | None:
        """Why it can't run, or None."""
        return None if self._program.is_file() else 'Press "Get scanners" to download it.'

    async def scan(self, root: Path, files: list[str]) -> list[RawFinding]:
        """Secrets anywhere in the folder."""
        return await asyncio.to_thread(self._scan, root)

    def _scan(self, root: Path) -> list[RawFinding]:
        with tempfile.TemporaryDirectory() as folder:
            report = Path(folder) / "report.json"
            run_tool(self._args(root, report), ok_codes=(0, _FOUND))
            try:
                items = json.loads(report.read_text(encoding="utf-8") or "[]")
            except (OSError, ValueError) as exc:
                raise ScannerFailed("gitleaks gave a report the app can't read.") from exc
        return [f for item in items if (f := self._finding(root, item))]

    def _args(self, root: Path, report: Path) -> list[str]:
        megabytes = str(max(1, WORKSPACE_MAX_FILE_BYTES // 1_000_000))
        return [
            str(self._program), "dir", str(root), "--no-banner", "--redact",
            "--report-format", "json", "--report-path", str(report),
            "--log-level", "error", "--max-target-megabytes", megabytes,
        ]  # fmt: skip

    def _finding(self, root: Path, item: dict[str, object]) -> RawFinding | None:
        path = folder_path(root, str(item.get("File", "")))
        if path is None:
            return None
        rule = str(item.get("RuleID", "secret"))
        return RawFinding(
            scanner=self.name,
            rule=rule,
            severity=Severity.HIGH,
            path=path,
            line=int(str(item.get("StartLine", 0))) or None,
            title=f"A secret is written in the file ({rule.replace('-', ' ')})",
            detail=str(item.get("Description", "")),
            fix_hint="Move the secret out of the file (an environment variable or a .env file "
            "that is never shared) and replace it where it was used.",
            shows_code=False,
        )

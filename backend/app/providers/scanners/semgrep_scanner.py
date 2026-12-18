"""Semgrep (if this computer has it): risky code in many languages, with downloaded rules."""

import asyncio
import json
import os
import shutil
from pathlib import Path

import httpx

from app.core.constants import (
    MAX_SEMGREP_RULES_BYTES,
    SEMGREP_RULES_URL,
    TOOL_DOWNLOAD_TIMEOUT_SECONDS,
    WORKSPACE_SKIP_DIRS,
)
from app.core.errors import DownloadFailed, ScannerFailed
from app.domain.scanning import RawFinding, Severity
from app.providers.scanners.common import folder_path, run_tool

_SEVERITY = {"ERROR": Severity.HIGH, "WARNING": Severity.MEDIUM}
_FOUND = 1  # with --error, Semgrep's exit code when it found something


def _checked_rules(body: bytes) -> dict[str, object]:
    """The downloaded pack, if it is what Semgrep's rule packs look like."""
    try:
        pack = json.loads(body) if len(body) <= MAX_SEMGREP_RULES_BYTES else None
    except ValueError:
        pack = None
    if not isinstance(pack, dict) or not isinstance(pack.get("rules"), list):
        raise DownloadFailed("Semgrep's rules came back in a form the app doesn't expect.")
    return pack


class SemgrepScanner:
    """Implements Scanner and SecurityDataSource. Usage data (metrics) is always off."""

    name = "Semgrep"

    def __init__(self, rules: Path) -> None:
        self._rules = rules

    def missing(self) -> str | None:
        """Why it can't run, or None."""
        if shutil.which("semgrep") is None:
            return "Not installed on this computer (optional)."
        return None if self._rules.is_file() else 'Press "Update security data" for its rules.'

    def can_update(self) -> bool:
        """Rules are only worth downloading when Semgrep is installed."""
        return shutil.which("semgrep") is not None

    async def update(self, root: Path) -> None:
        """Download the default rule pack (patterns as JSON, never run as code)."""
        timeout = httpx.Timeout(TOOL_DOWNLOAD_TIMEOUT_SECONDS)
        try:
            async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
                response = await client.get(
                    SEMGREP_RULES_URL, headers={"Accept": "application/json"}
                )
                response.raise_for_status()
        except httpx.HTTPError as exc:
            raise DownloadFailed(f"Semgrep's rules could not be downloaded: {exc}") from exc
        self._rules.parent.mkdir(parents=True, exist_ok=True)
        # Written back as plain ASCII: Semgrep on Windows reads it in the old code page.
        self._rules.write_text(json.dumps(_checked_rules(response.content)), encoding="ascii")

    async def scan(self, root: Path, files: list[str]) -> list[RawFinding]:
        """Problems in the folder's code, offline."""
        return await asyncio.to_thread(self._scan, root)

    def _scan(self, root: Path) -> list[RawFinding]:
        program = shutil.which("semgrep") or "semgrep"
        excludes = [arg for name in sorted(WORKSPACE_SKIP_DIRS) for arg in ("--exclude", name)]
        args = [
            program, "scan", "--config", str(self._rules), "--json", "--metrics=off",
            "--disable-version-check", "--quiet", "--error", *excludes, str(root),
        ]  # fmt: skip
        env = {**os.environ, "PYTHONUTF8": "1"}  # Semgrep is Python: read files as UTF-8
        done = run_tool(args, ok_codes=(0, _FOUND), env=env)
        try:
            results = json.loads(done.stdout)["results"]
        except (ValueError, KeyError) as exc:
            raise ScannerFailed("Semgrep gave a report the app can't read.") from exc
        return [f for item in results if (f := self._finding(root, item))]

    def _finding(self, root: Path, item: dict[str, object]) -> RawFinding | None:
        path = folder_path(root, str(item.get("path", "")))
        extra = item.get("extra")
        start = item.get("start")
        if path is None or not isinstance(extra, dict) or not isinstance(start, dict):
            return None
        rule = str(item.get("check_id", "")).rsplit(".", 1)[-1]
        return RawFinding(
            scanner=self.name,
            rule=rule,
            severity=_SEVERITY.get(str(extra.get("severity")), Severity.LOW),
            path=path,
            line=int(start.get("line", 0)) or None,
            title=rule.replace("-", " ").capitalize(),
            detail=str(extra.get("message", ""))[:600],
        )

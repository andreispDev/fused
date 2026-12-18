"""OSV-Scanner: known-vulnerable package versions, checked against downloaded lists."""

import asyncio
import json
import os
from collections.abc import Iterator
from pathlib import Path

from app.core.errors import ScannerFailed
from app.domain.scanning import RawFinding, Severity
from app.providers.scanners.common import folder_path, run_tool

_FOUND, _NO_PACKAGES = 1, 128  # its exit codes: vulnerabilities found; no package lists
_HIGH, _MEDIUM = 7.0, 4.0  # CVSS scores


def _severity(scores: list[float]) -> Severity:
    worst = max(scores, default=_MEDIUM)
    return (
        Severity.HIGH if worst >= _HIGH else Severity.MEDIUM if worst >= _MEDIUM else Severity.LOW
    )


def _scores(package: dict[str, object]) -> list[float]:
    groups = package.get("groups")
    scores = []
    for group in groups if isinstance(groups, list) else []:
        try:
            scores.append(float(group.get("max_severity") or ""))
        except (TypeError, ValueError):
            continue
    return scores


def _fixed_versions(package: dict[str, object]) -> list[str]:
    found: set[str] = set()
    for vulnerability in package.get("vulnerabilities") or []:  # type: ignore[attr-defined]
        for affected in vulnerability.get("affected", []):
            for span in affected.get("ranges", []):
                found |= {e["fixed"] for e in span.get("events", []) if "fixed" in e}
    return sorted(found, key=lambda v: [int(p) if p.isdigit() else 0 for p in v.split(".")])


class OsvScanner:
    """Implements Scanner and SecurityDataSource with the downloaded osv-scanner program."""

    name = "OSV-Scanner"

    def __init__(self, program: Path, databases: Path) -> None:
        self._program = program
        self._databases = databases

    def missing(self) -> str | None:
        """Why it can't run, or None."""
        if not self._program.is_file():
            return 'Press "Get scanners" to download it.'
        return None if self._databases.is_dir() else 'Press "Update security data" first.'

    def can_update(self) -> bool:
        """The lists are downloaded by the program itself."""
        return self._program.is_file()

    async def update(self, root: Path) -> None:
        """Download the vulnerability lists for the kinds of packages this folder uses."""
        await asyncio.to_thread(self._run, root, True)

    async def scan(self, root: Path, files: list[str]) -> list[RawFinding]:
        """Vulnerable packages in the folder's package lists, offline."""
        report = await asyncio.to_thread(self._run, root, False)
        return list(self._findings(root, report))

    def _run(self, root: Path, download: bool) -> dict[str, object]:
        args = [str(self._program), "scan", "source", "--offline", "--format", "json", "-r"]
        args += ["--download-offline-databases"] if download else ["--offline-vulnerabilities"]
        env = {**os.environ, "OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY": str(self._databases)}
        done = run_tool([*args, str(root)], ok_codes=(0, _FOUND, _NO_PACKAGES), env=env)
        if done.returncode == _NO_PACKAGES or not done.stdout.strip():
            return {}
        try:
            report: dict[str, object] = json.loads(done.stdout)
        except ValueError as exc:
            raise ScannerFailed("OSV-Scanner gave a report the app can't read.") from exc
        return report

    def _findings(self, root: Path, report: dict[str, object]) -> Iterator[RawFinding]:
        for result in report.get("results") or []:  # type: ignore[attr-defined]
            path = folder_path(root, str(result.get("source", {}).get("path", "")))
            for package in result.get("packages", []) if path else []:
                yield self._finding(str(path), package)

    def _finding(self, path: str, package: dict[str, object]) -> RawFinding:
        info = package.get("package") or {}
        name, version = info.get("name", "?"), info.get("version", "?")  # type: ignore[attr-defined]
        count = len(package.get("vulnerabilities") or [])  # type: ignore[arg-type]
        fixed = _fixed_versions(package)
        hint = f"Use version {fixed[-1]} or newer." if fixed else "No fixed version is listed."
        return RawFinding(
            scanner=self.name,
            rule=f"{name}@{version}",
            severity=_severity(_scores(package)),
            path=path,
            line=None,
            title=f"{name} {version} has {count} known vulnerabilit{'y' if count == 1 else 'ies'}",
            detail=f"Listed in {path} at version {version}.",
            fix_hint=hint,
        )

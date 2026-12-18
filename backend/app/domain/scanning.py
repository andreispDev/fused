"""Problem and security scans of a linked folder (pure Python)."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from pathlib import Path
from typing import Protocol


class Severity(StrEnum):
    """How bad a problem is; the report is sorted by it."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class ScanStatus(StrEnum):
    """Where a scan stands."""

    RUNNING = "running"
    EXPLAINING = "explaining"  # problems found; the model explains them one by one
    DONE = "done"
    FAILED = "failed"


@dataclass(frozen=True)
class RawFinding:
    """A problem as a scanner reports it."""

    scanner: str
    rule: str
    severity: Severity
    path: str  # relative to the folder, forward slashes
    line: int | None  # None: the whole file (a package list)
    title: str
    detail: str = ""
    fix_hint: str = ""
    shows_code: bool = True  # False for secrets: their lines are never sent to a model


@dataclass(frozen=True)
class Finding:
    """A problem in a saved report, with the model's plain-words explanation."""

    id: str
    scan_id: str
    raw: RawFinding
    explanation: str = ""


@dataclass(frozen=True)
class Scan:
    """One scan of a project's folder."""

    id: str
    project_id: str
    started_at: datetime
    status: ScanStatus
    scanners: tuple[str, ...] = ()
    notes: tuple[str, ...] = ()  # scanners that were skipped or failed, and why
    findings: tuple[Finding, ...] = ()


class Scanner(Protocol):
    """Runs one scanning tool on a folder, offline."""

    name: str

    def missing(self) -> str | None: ...

    async def scan(self, root: Path, files: list[str]) -> list[RawFinding]: ...


class SecurityDataSource(Protocol):
    """A scanner whose rules or vulnerability lists are downloaded on request."""

    name: str

    def can_update(self) -> bool: ...

    async def update(self, root: Path) -> None: ...


class ToolInstaller(Protocol):
    """Downloads the scanning programs the app doesn't ship (fixed versions, checksums checked)."""

    def missing_tools(self) -> list[str]: ...

    async def install(self) -> list[str]: ...


class ScanRepository(Protocol):
    """Scan reports (the latest per project)."""

    def latest(self, project_id: str) -> Scan | None: ...

    def get(self, scan_id: str) -> Scan | None: ...

    def get_finding(self, finding_id: str) -> Finding | None: ...

    def save(self, scan: Scan) -> Scan: ...

    def save_finding(self, finding: Finding) -> None: ...

    def delete_for_project(self, project_id: str) -> None: ...

    def list_unfinished(self) -> list[Scan]: ...

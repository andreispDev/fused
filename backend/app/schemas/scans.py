"""Response DTOs for scanners and scan reports."""

from datetime import datetime

from pydantic import BaseModel

from app.domain.scanning import ScanStatus, Severity


class ScannerOut(BaseModel):
    """One scanner and whether it can run."""

    name: str
    purpose: str
    ready: bool
    missing: str | None = None  # why not, and what to press


class ScannersOut(BaseModel):
    """GET /api/scanners"""

    scanners: list[ScannerOut]
    can_download: bool  # some programs are not downloaded yet


class FindingOut(BaseModel):
    """One problem in the report."""

    id: str
    scanner: str
    rule: str
    severity: Severity
    path: str
    line: int | None
    title: str
    detail: str
    fix_hint: str
    explanation: str
    can_fix: bool  # a text file: "Fix this" can propose a change


class ScanOut(BaseModel):
    """A scan and its report, worst problems first."""

    id: str
    started_at: datetime
    status: ScanStatus
    scanners: list[str]
    notes: list[str]
    counts: dict[Severity, int]
    findings: list[FindingOut]

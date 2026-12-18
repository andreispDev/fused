"""Scan a project's linked folder with every ready scanner; then explain each problem."""

from collections.abc import Sequence
from dataclasses import replace

from app.core.constants import MAX_FINDINGS
from app.core.errors import AppError, NoScannerReady, ScannerFailed, ScanNotFound
from app.domain.models import new_id, utc_now
from app.domain.scanning import (
    Finding,
    RawFinding,
    Scan,
    Scanner,
    ScanRepository,
    ScanStatus,
    Severity,
)
from app.domain.workspace import FolderAccess
from app.schemas.scans import FindingOut, ScanOut
from app.services.finding_explainer import FindingExplainer
from app.services.job_queue import JobQueue
from app.services.text_edits import is_editable
from app.services.workspace_service import WorkspaceService

_RANK = {Severity.HIGH: 0, Severity.MEDIUM: 1, Severity.LOW: 2}
INTERRUPTED_SCAN = "The app was closed during this scan. Scan again."


def merge_findings(raw: Sequence[RawFinding]) -> list[RawFinding]:
    """Worst first, then by file and line; two scanners reporting one spot count once."""
    ordered = sorted(raw, key=lambda f: (_RANK[f.severity], f.path, f.line or 0, f.scanner))
    seen: set[tuple[str, int | str]] = set()
    merged = []
    for finding in ordered:
        spot = (finding.path, finding.line if finding.line else finding.rule)
        if spot not in seen:
            seen.add(spot)
            merged.append(finding)
    return merged[:MAX_FINDINGS]


def finding_out(finding: Finding, scan_done: bool) -> FindingOut:
    """A problem as the report shows it."""
    raw = finding.raw
    return FindingOut(
        id=finding.id,
        scanner=raw.scanner,
        rule=raw.rule,
        severity=raw.severity,
        path=raw.path,
        line=raw.line,
        title=raw.title,
        detail=raw.detail,
        fix_hint=raw.fix_hint,
        explanation=finding.explanation,
        can_fix=scan_done and is_editable(raw.path),
    )


def scan_out(scan: Scan) -> ScanOut:
    """The report, with counts by severity."""
    done = scan.status in (ScanStatus.DONE, ScanStatus.EXPLAINING)
    return ScanOut(
        id=scan.id,
        started_at=scan.started_at,
        status=scan.status,
        scanners=list(scan.scanners),
        notes=list(scan.notes),
        counts={s: sum(f.raw.severity == s for f in scan.findings) for s in Severity},
        findings=[finding_out(finding, done) for finding in scan.findings],
    )


class ScanService:
    """Scanners take turns with file reading; explanations run after, and can be stopped."""

    def __init__(  # noqa: PLR0913  (scanners, reports, folder, disk, model, turn-taking)
        self,
        scanners: Sequence[Scanner],
        scans: ScanRepository,
        workspace: WorkspaceService,
        access: FolderAccess,
        explainer: FindingExplainer,
        queue: JobQueue,
    ) -> None:
        self._scanners = scanners
        self._scans = scans
        self._workspace = workspace
        self._access = access
        self._explainer = explainer
        self._queue = queue
        self._stopped: set[str] = set()

    def start(self, project_id: str) -> ScanOut:
        """Save a running scan (run() does the work, in the background)."""
        self._workspace.root(project_id)
        if all(scanner.missing() for scanner in self._scanners):
            raise NoScannerReady()
        scan = Scan(new_id(), project_id, utc_now(), ScanStatus.RUNNING)
        return scan_out(self._scans.save(scan))

    async def run(self, scan_id: str) -> None:
        """Run every ready scanner, save the report, then explain each problem."""
        scan = self._require(scan_id)
        try:
            async with self._queue.turn():
                scan = await self._scan(scan)
        except AppError as exc:
            self.mark_failed(scan_id, exc.message)
            return
        await self._explain_all(scan)

    def latest(self, project_id: str) -> ScanOut | None:
        """The project's newest report, or None."""
        self._workspace.root(project_id)
        scan = self._scans.latest(project_id)
        return scan_out(scan) if scan else None

    def stop(self, scan_id: str) -> None:
        """Stop explaining (the problems found stay in the report)."""
        self._require(scan_id)
        self._stopped.add(scan_id)

    def mark_failed(self, scan_id: str, message: str) -> None:
        """End a scan with a note saying why."""
        scan = self._scans.get(scan_id)
        if scan is not None:
            self._scans.save(replace(scan, status=ScanStatus.FAILED, notes=(*scan.notes, message)))

    def fail_interrupted(self) -> None:
        """At startup: scans the closed app left unfinished."""
        for scan in self._scans.list_unfinished():
            done = ScanStatus.DONE if scan.findings else ScanStatus.FAILED
            self._scans.save(replace(scan, status=done, notes=(*scan.notes, INTERRUPTED_SCAN)))

    async def forget_project(self, project_id: str) -> None:
        """The project is being deleted: drop its reports."""
        self._scans.delete_for_project(project_id)

    async def _scan(self, scan: Scan) -> Scan:
        root = self._workspace.root(scan.project_id)
        files = [entry.relative for entry in self._access.list_files(root)[0]]
        raw: list[RawFinding] = []
        used: list[str] = []
        notes: list[str] = []
        for scanner in self._scanners:
            if reason := scanner.missing():
                notes.append(f"{scanner.name} didn't run: {reason}")
                continue
            try:
                raw += await scanner.scan(root, files)
                used.append(scanner.name)
            except ScannerFailed as exc:
                notes.append(exc.message)
        findings = tuple(Finding(new_id(), scan.id, r) for r in merge_findings(raw))
        status = ScanStatus.EXPLAINING if findings else ScanStatus.DONE
        updated = replace(
            scan, status=status, scanners=tuple(used), notes=tuple(notes), findings=findings
        )
        return self._scans.save(updated)

    async def _explain_all(self, scan: Scan) -> None:
        if scan.status != ScanStatus.EXPLAINING:
            return
        root = self._workspace.root(scan.project_id)
        note = ""
        for finding in scan.findings:
            if scan.id in self._stopped:
                note = "Explaining was stopped."
                break
            try:
                text = await self._explainer.explain(root, finding.raw)
            except AppError as exc:
                note = f"Explanations stopped: {exc.message}"
                break
            self._scans.save_finding(replace(finding, explanation=text))
        self._stopped.discard(scan.id)
        current = self._require(scan.id)
        notes = (*current.notes, note) if note else current.notes
        self._scans.save(replace(current, status=ScanStatus.DONE, notes=notes))

    def _require(self, scan_id: str) -> Scan:
        scan = self._scans.get(scan_id)
        if scan is None:
            raise ScanNotFound(scan_id)
        return scan

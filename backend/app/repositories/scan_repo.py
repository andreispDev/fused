"""Scan reports in SQLite. Problem texts and explanations go through the cipher."""

import json

from sqlmodel import Session, col, select

from app.db.engine import SessionFactory
from app.db.tables import FindingRow, ScanRow
from app.domain.interfaces import Cipher
from app.domain.scanning import Finding, RawFinding, Scan, ScanStatus, Severity
from app.repositories.base import BaseRepository
from app.repositories.time import as_utc

_SEALED = ("title", "detail", "fix_hint", "explanation")


class SqlScanRepository(BaseRepository[ScanRow]):
    """Implements ScanRepository and Resealable."""

    row_type = ScanRow

    def __init__(self, sessions: SessionFactory, cipher: Cipher) -> None:
        super().__init__(sessions)
        self._cipher = cipher

    def latest(self, project_id: str) -> Scan | None:
        """The project's newest scan, or None."""
        statement = (
            select(ScanRow)
            .where(ScanRow.project_id == project_id)
            .order_by(col(ScanRow.started_at).desc())
        )
        with self._sessions() as session:
            row = session.exec(statement).first()
        return self._to_domain(row) if row else None

    def get(self, scan_id: str) -> Scan | None:
        """One scan with its problems, or None."""
        row = self._get_row(scan_id)
        return self._to_domain(row) if row else None

    def get_finding(self, finding_id: str) -> Finding | None:
        """One problem, or None."""
        with self._sessions() as session:
            row = session.get(FindingRow, finding_id)
        return self._finding(row) if row else None

    def save(self, scan: Scan) -> Scan:
        """Insert or update a scan; its problems are replaced by the ones given."""
        row = ScanRow(
            id=scan.id,
            project_id=scan.project_id,
            started_at=scan.started_at,
            status=scan.status.value,
            scanners=json.dumps(list(scan.scanners)),
            notes=self._cipher.seal(json.dumps(list(scan.notes))),
        )
        self._save_row(row)
        with self._sessions() as session:
            self._delete_findings(session, [scan.id])
            for position, finding in enumerate(scan.findings):
                session.add(self._row(finding, position))
            session.commit()
        saved = self.get(scan.id)
        assert saved is not None  # just written
        return saved

    def list_unfinished(self) -> list[Scan]:
        """Scans still running or explaining (after a restart they never will finish)."""
        done = (ScanStatus.DONE.value, ScanStatus.FAILED.value)
        statement = select(ScanRow).where(col(ScanRow.status).not_in(done))
        with self._sessions() as session:
            rows = session.exec(statement).all()
        return [self._to_domain(row) for row in rows]

    def save_finding(self, finding: Finding) -> None:
        """Update one problem (its explanation)."""
        with self._sessions() as session:
            row = session.get(FindingRow, finding.id)
            if row is not None:
                row.explanation = self._cipher.seal(finding.explanation)
                session.add(row)
                session.commit()

    def delete_for_project(self, project_id: str) -> None:
        """Delete a project's scans without reading them."""
        with self._sessions() as session:
            rows = session.exec(select(ScanRow).where(ScanRow.project_id == project_id)).all()
            self._delete_findings(session, [row.id for row in rows])
            for row in rows:
                session.delete(row)
            session.commit()

    def reseal_all(self) -> int:
        """Rewrite every sealed text with the cipher's current state."""
        with self._sessions() as session:
            scans = session.exec(select(ScanRow)).all()
            for scan in scans:
                scan.notes = self._reseal(scan.notes)
                session.add(scan)
            for row in session.exec(select(FindingRow)).all():
                for name in _SEALED:
                    setattr(row, name, self._reseal(getattr(row, name)))
                session.add(row)
            session.commit()
            return len(scans)

    def _reseal(self, text: str) -> str:
        return self._cipher.seal(self._cipher.open(text)) if text else text

    @staticmethod
    def _delete_findings(session: Session, scan_ids: list[str]) -> None:
        statement = select(FindingRow).where(col(FindingRow.scan_id).in_(scan_ids))
        for row in session.exec(statement).all():
            session.delete(row)

    def _row(self, finding: Finding, position: int) -> FindingRow:
        raw = finding.raw
        return FindingRow(
            id=finding.id,
            scan_id=finding.scan_id,
            position=position,
            scanner=raw.scanner,
            rule=raw.rule,
            severity=raw.severity.value,
            path=raw.path,
            line=raw.line,
            title=self._cipher.seal(raw.title),
            detail=self._cipher.seal(raw.detail),
            fix_hint=self._cipher.seal(raw.fix_hint),
            shows_code=raw.shows_code,
            explanation=self._cipher.seal(finding.explanation),
        )

    def _finding(self, row: FindingRow) -> Finding:
        raw = RawFinding(
            scanner=row.scanner,
            rule=row.rule,
            severity=Severity(row.severity),
            path=row.path,
            line=row.line,
            title=self._cipher.open(row.title),
            detail=self._cipher.open(row.detail),
            fix_hint=self._cipher.open(row.fix_hint),
            shows_code=row.shows_code,
        )
        return Finding(row.id, row.scan_id, raw, self._cipher.open(row.explanation))

    def _to_domain(self, row: ScanRow) -> Scan:
        statement = (
            select(FindingRow)
            .where(FindingRow.scan_id == row.id)
            .order_by(col(FindingRow.position))
        )
        with self._sessions() as session:
            findings = tuple(self._finding(f) for f in session.exec(statement).all())
        return Scan(
            id=row.id,
            project_id=row.project_id,
            started_at=as_utc(row.started_at),
            status=ScanStatus(row.status),
            scanners=tuple(json.loads(row.scanners)),
            notes=tuple(json.loads(self._cipher.open(row.notes))),
            findings=findings,
        )

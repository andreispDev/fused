"""Scans of a project's linked folder: scanners, security data, reports and "Fix this"."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Response, status

from app.api.background import scan_safely
from app.core.container import get_finding_fixer, get_scan_service, get_scanner_setup
from app.schemas.scans import ScannersOut, ScanOut
from app.schemas.workspace import ChangeSetOut
from app.services.finding_fixer import FindingFixer
from app.services.scan_service import ScanService
from app.services.scanner_setup import ScannerSetup

router = APIRouter(tags=["scans"])
Setup = Annotated[ScannerSetup, Depends(get_scanner_setup)]
Scans = Annotated[ScanService, Depends(get_scan_service)]
Fixer = Annotated[FindingFixer, Depends(get_finding_fixer)]


@router.get("/scanners")
def list_scanners(setup: Setup) -> ScannersOut:
    """Every scanner and whether it can run."""
    return setup.status()


@router.post("/scanners/install")
async def install_scanners(setup: Setup) -> ScannersOut:
    """Download gitleaks and OSV-Scanner (fixed versions, checksums checked)."""
    return await setup.install()


@router.post("/folders/{folder_id}/security-data")
async def update_security_data(folder_id: str, setup: Setup) -> ScannersOut:
    """Download Semgrep's rules and the vulnerability lists this folder needs."""
    return await setup.update_data(folder_id)


@router.post("/folders/{folder_id}/scans", status_code=status.HTTP_202_ACCEPTED)
def start_scan(folder_id: str, scans: Scans, background: BackgroundTasks) -> ScanOut:
    """Start a scan; it runs (and explains its problems) in the background."""
    scan = scans.start(folder_id)
    background.add_task(scan_safely, scans, scan.id)
    return scan


@router.get("/folders/{folder_id}/scans/latest")
def latest_scan(folder_id: str, scans: Scans) -> ScanOut | None:
    """The newest report (null if the folder was never scanned)."""
    return scans.latest(folder_id)


@router.post("/scans/{scan_id}/stop", status_code=status.HTTP_204_NO_CONTENT)
def stop_explaining(scan_id: str, scans: Scans) -> Response:
    """Stop explaining; the problems found stay."""
    scans.stop(scan_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/findings/{finding_id}/fix", status_code=status.HTTP_201_CREATED)
async def fix_finding(finding_id: str, fixer: Fixer) -> ChangeSetOut:
    """Ask for a change that fixes the problem. Nothing is written until it is approved."""
    return await fixer.propose_fix(finding_id)

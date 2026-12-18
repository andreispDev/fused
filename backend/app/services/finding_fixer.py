""" "Fix this": turn a problem into a proposed change (Phase 12), for the user to approve."""

from app.core.errors import ScanNotFound
from app.domain.scanning import ScanRepository
from app.schemas.workspace import ChangeSetOut
from app.services.change_service import ChangeService
from app.services.finding_explainer import change_request_for


class FindingFixer:
    """Nothing is written here: the change waits for approval like any other."""

    def __init__(self, scans: ScanRepository, changes: ChangeService) -> None:
        self._scans = scans
        self._changes = changes

    async def propose_fix(self, finding_id: str) -> ChangeSetOut:
        """A change set for the problem's file, made by the local model."""
        finding = self._scans.get_finding(finding_id)
        scan = self._scans.get(finding.scan_id) if finding else None
        if finding is None or scan is None:
            raise ScanNotFound(finding_id)
        request = change_request_for(finding.raw)
        return await self._changes.propose(scan.project_id, request, [finding.raw.path])

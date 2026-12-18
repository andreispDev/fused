"""Bandit: risky Python code. Run as a library, so the desktop app needs no separate Python."""

import asyncio
import re
from pathlib import Path

from bandit.core import config, manager

from app.domain.scanning import RawFinding, Severity
from app.providers.scanners.common import folder_path

# Bandit's "hardcoded password" messages quote the password itself: never keep it.
_QUOTED = re.compile(r":\s*'.*'?$")
_PASSWORD_TESTS = ("B105", "B106", "B107")


def _detail(test_id: str, text: str) -> str:
    return _QUOTED.sub(": (hidden)", text) if test_id in _PASSWORD_TESTS else text


def _title(detail: str) -> str:
    """Bandit's message up to its advice: "Use of weak MD5 hash for security"."""
    first = detail.split(" - ")[0].split(". ")[0].removesuffix(".")
    first = first.removesuffix(": (hidden)")
    return first[:1].upper() + first[1:]


class BanditScanner:
    """Implements Scanner for .py files."""

    name = "Bandit"

    def missing(self) -> str | None:
        """Always there: it ships with the app."""
        return None

    async def scan(self, root: Path, files: list[str]) -> list[RawFinding]:
        """Problems in the folder's Python files."""
        python = [str(root / f) for f in files if f.endswith(".py")]
        return await asyncio.to_thread(self._scan, root, python) if python else []

    def _scan(self, root: Path, paths: list[str]) -> list[RawFinding]:
        bandit = manager.BanditManager(config.BanditConfig(), "file", quiet=True)
        bandit.discover_files(paths, recursive=False)
        bandit.run_tests()
        findings = []
        for issue in bandit.get_issue_list():
            path = folder_path(root, issue.fname)
            if path is None:
                continue
            detail = _detail(issue.test_id, issue.text)
            findings.append(
                RawFinding(
                    scanner=self.name,
                    rule=issue.test_id,
                    severity=Severity(issue.severity.lower()),
                    path=path,
                    line=issue.lineno,
                    title=_title(detail),
                    detail=detail,
                    shows_code=issue.test_id not in _PASSWORD_TESTS,
                )
            )
        return findings

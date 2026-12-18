"""Scanner adapters: Bandit for real (offline), the others from saved reports."""

import asyncio
import hashlib
import json
from pathlib import Path

import pytest

from app.core.errors import DownloadFailed
from app.domain.scanning import Severity
from app.providers.scanners.bandit_scanner import BanditScanner
from app.providers.scanners.gitleaks_scanner import GitleaksScanner
from app.providers.scanners.osv_scanner import OsvScanner
from app.providers.scanners.semgrep_scanner import _checked_rules
from app.providers.scanners.tool_installer import GitHubToolInstaller

RISKY = """import hashlib, subprocess
TOKEN = "hunter2-very-secret"

def run(cmd):
    return subprocess.call(cmd, shell=True)

def digest(data):
    return hashlib.md5(data).hexdigest()
"""


def test_bandit_finds_risky_python_and_hides_passwords(tmp_path: Path) -> None:
    (tmp_path / "app.py").write_text(RISKY)

    findings = asyncio.run(BanditScanner().scan(tmp_path, ["app.py"]))

    rules = {f.rule: f for f in findings}
    assert rules["B602"].severity == Severity.HIGH and rules["B602"].line == 5
    assert rules["B324"].path == "app.py"
    assert rules["B324"].title == "Use of weak MD5 hash for security"
    assert rules["B105"].title == "Possible hardcoded password"
    assert "hunter2" not in rules["B105"].detail
    assert rules["B105"].shows_code is False


def test_gitleaks_findings_never_keep_the_secret(tmp_path: Path) -> None:
    scanner = GitleaksScanner(tmp_path / "gitleaks.exe")
    item = {"RuleID": "github-pat", "File": str(tmp_path / "config.py"), "StartLine": 3,
            "Secret": "REDACTED", "Description": "GitHub token"}  # fmt: skip

    finding = scanner._finding(tmp_path, item)

    assert finding is not None
    assert (finding.path, finding.line, finding.severity) == ("config.py", 3, Severity.HIGH)
    assert finding.shows_code is False
    assert scanner.missing() is not None  # not downloaded


def test_skipped_folders_are_left_out_of_reports(tmp_path: Path) -> None:
    item = {"RuleID": "x", "File": str(tmp_path / "node_modules" / "a.js"), "StartLine": 1}

    assert GitleaksScanner(tmp_path / "g.exe")._finding(tmp_path, item) is None


def test_osv_reports_one_finding_per_package_with_the_fixed_version(tmp_path: Path) -> None:
    package = {
        "package": {"name": "pillow", "version": "9.0"},
        "groups": [{"max_severity": "9.8"}, {"max_severity": "5.0"}],
        "vulnerabilities": [
            {"affected": [{"ranges": [{"events": [{"introduced": "0"}, {"fixed": "9.0.1"}]}]}]},
            {"affected": [{"ranges": [{"events": [{"fixed": "10.3.0"}]}]}]},
        ],
    }
    report = {"results": [{"source": {"path": str(tmp_path / "requirements.txt")},
                           "packages": [package]}]}  # fmt: skip

    [finding] = list(OsvScanner(tmp_path / "osv.exe", tmp_path / "db")._findings(tmp_path, report))

    assert finding.title == "pillow 9.0 has 2 known vulnerabilities"
    assert (finding.severity, finding.path, finding.line) == (
        Severity.HIGH,
        "requirements.txt",
        None,
    )
    assert finding.fix_hint == "Use version 10.3.0 or newer."


def test_a_download_that_fails_its_checksum_is_not_kept(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    installer = GitHubToolInstaller(tmp_path)

    async def fake_download(_url: str) -> bytes:
        return b"not the real program"

    monkeypatch.setattr(installer, "_download", fake_download)
    with pytest.raises(DownloadFailed):
        asyncio.run(installer.install())
    assert list(tmp_path.iterdir()) == []
    assert hashlib.sha256(b"not the real program").hexdigest() not in str(installer._tools)


def test_semgrep_rules_are_kept_as_plain_ascii_json() -> None:
    pack = _checked_rules(json.dumps({"rules": [{"id": "x", "message": "café"}]}).encode())

    assert json.dumps(pack).isascii()
    with pytest.raises(DownloadFailed):
        _checked_rules(b"<html>not rules</html>")

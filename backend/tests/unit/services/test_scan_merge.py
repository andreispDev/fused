"""The report's order, and one entry per spot when two scanners agree."""

from app.domain.scanning import RawFinding, Severity
from app.services.scan_service import merge_findings


def raw(
    scanner: str, severity: Severity, path: str, line: int | None, rule: str = "r"
) -> RawFinding:
    return RawFinding(scanner, rule, severity, path, line, f"{scanner} {rule}")


def test_worst_first_and_two_scanners_on_one_line_count_once() -> None:
    findings = [
        raw("Bandit", Severity.LOW, "a.py", 1),
        raw("Semgrep", Severity.HIGH, "b.py", 6),
        raw("Bandit", Severity.HIGH, "b.py", 6),
        raw("OSV-Scanner", Severity.MEDIUM, "requirements.txt", None, "pillow@9"),
        raw("OSV-Scanner", Severity.MEDIUM, "requirements.txt", None, "black@24"),
    ]

    merged = merge_findings(findings)

    assert [(f.scanner, f.path) for f in merged] == [
        ("Bandit", "b.py"),
        ("OSV-Scanner", "requirements.txt"),
        ("OSV-Scanner", "requirements.txt"),
        ("Bandit", "a.py"),
    ]

"""The report's order, and one entry per spot when two scanners agree."""

from app.domain.scanning import RawFinding, Severity
from app.services.finding_explainer import change_request_for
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


def test_fix_request_names_the_spot_once() -> None:
    finding = RawFinding(
        "Bandit", "B602", Severity.HIGH, "app.py", 6, "Shell=True used",
        detail="Shell=True used, security issue.", fix_hint="Pass a list.",
    )  # fmt: skip

    request = change_request_for(finding)

    assert request == "Fix this problem in app.py at line 6: Shell=True used. Pass a list."

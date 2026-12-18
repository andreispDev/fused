"""A fixture folder with known problems: found, explained, and fixed only after approval."""

import json
from collections.abc import Callable
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.domain.models import ChatTurn
from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]
RISKY = "import subprocess\n\n\ndef run(cmd):\n    return subprocess.call(cmd, shell=True)\n"


@pytest.fixture
def risky_folder(tmp_path_factory: pytest.TempPathFactory, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.delenv("LOCALAPPDATA", raising=False)  # pytest's temp folders live inside it
    monkeypatch.setenv("PATH", "")  # no Semgrep from this computer: only Bandit runs
    root = tmp_path_factory.mktemp("risky")
    (root / "tool.py").write_text(RISKY)
    return root


def answer(messages: list[ChatTurn]) -> str:
    """Explanations in plain words; for a change, JSON edits."""
    if "change files" in messages[0].content:
        edit = {"file": "tool.py", "find": "cmd, shell=True", "replace": "cmd.split()"}
        return json.dumps({"summary": "Runs the command without a shell.", "edits": [edit]})
    return "What it means: the command runs through a shell."


def scanned(client: TestClient, root: Path) -> tuple[str, dict[str, object]]:
    project_id: str = client.post("/api/folders", json={"name": "Tools"}).json()["id"]
    client.put(f"/api/folders/{project_id}/workspace", json={"path": str(root)})
    assert client.post(f"/api/folders/{project_id}/scans").status_code == 202
    report: dict[str, object] = client.get(f"/api/folders/{project_id}/scans/latest").json()
    return project_id, report


def test_known_problems_are_found_and_explained(
    make_client: ClientFactory, risky_folder: Path
) -> None:
    client = make_client(llm=FakeLLM(complete_with=answer))

    _, report = scanned(client, risky_folder)

    findings = report["findings"]
    assert isinstance(findings, list)
    shell = next(f for f in findings if f["rule"] == "B602")
    assert (report["status"], shell["severity"], shell["path"], shell["line"]) == (
        "done", "high", "tool.py", 5,
    )  # fmt: skip
    assert shell["explanation"].startswith("What it means")
    assert report["scanners"] == ["Bandit"]
    assert any("gitleaks" in note for note in report["notes"])  # type: ignore[union-attr]


def test_fix_this_proposes_a_change_but_writes_nothing(
    make_client: ClientFactory, risky_folder: Path
) -> None:
    client = make_client(llm=FakeLLM(complete_with=answer))
    _, report = scanned(client, risky_folder)
    shell = next(f for f in report["findings"] if f["rule"] == "B602")  # type: ignore[union-attr]

    change_set = client.post(f"/api/findings/{shell['id']}/fix").json()

    assert change_set["changes"][0]["path"] == "tool.py"
    assert (risky_folder / "tool.py").read_text() == RISKY  # waits for approval


def test_scanners_report_what_they_need(make_client: ClientFactory, risky_folder: Path) -> None:
    status = make_client().get("/api/scanners").json()

    ready = {s["name"]: s["ready"] for s in status["scanners"]}
    assert ready == {"Bandit": True, "Semgrep": False, "gitleaks": False, "OSV-Scanner": False}
    assert status["can_download"] is True

"""A project's folder on this computer: link, read, ask the Reader, change files, undo."""

import json
from collections.abc import Callable
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.domain.models import ChatTurn
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.sse_helpers import parse_sse

ClientFactory = Callable[..., TestClient]
CODE = "def total(a, b):\r\n    return a - b\r\n"


@pytest.fixture
def project_folder(
    tmp_path_factory: pytest.TempPathFactory, monkeypatch: pytest.MonkeyPatch
) -> Path:
    monkeypatch.delenv("LOCALAPPDATA", raising=False)  # pytest's temp folders live inside it
    root = tmp_path_factory.mktemp("shop")
    (root / "src").mkdir()
    (root / "src" / "math.py").write_bytes(CODE.encode())
    (root / "notes.md").write_text("The shop opens at 9.")
    (root / ".env").write_text("TOKEN=secret")
    return root


def fix_reply(_messages: list[ChatTurn]) -> str:
    edit = {"file": "src/math.py", "find": "    return a - b", "replace": "    return a + b"}
    return json.dumps({"summary": "Adds instead of subtracting.", "edits": [edit]})


def linked(client: TestClient, root: Path) -> str:
    project_id: str = client.post("/api/folders", json={"name": "Shop"}).json()["id"]
    response = client.put(f"/api/folders/{project_id}/workspace", json={"path": str(root)})
    assert response.status_code == 200, response.text
    return project_id


def test_a_linked_folder_is_read_without_its_secrets(
    make_client: ClientFactory, project_folder: Path
) -> None:
    client = make_client()
    project_id = linked(client, project_folder)

    status = client.get(f"/api/folders/{project_id}/workspace").json()
    files = client.get(f"/api/folders/{project_id}/workspace/files").json()

    assert (status["total"], status["ready"]) == (2, 2)
    assert [(f["path"], f["editable"]) for f in files] == [
        ("notes.md", True),
        ("src/math.py", True),
    ]
    assert client.get(f"/api/folders/{project_id}/files").json() == []  # not shared uploads


def test_a_reader_chat_cites_the_file_and_line(
    make_client: ClientFactory, project_folder: Path
) -> None:
    llm = FakeLLM(tokens=["At 9."], completion="Title")
    client = make_client(llm=llm, store=FakeVectorStore(scores=[0.8]))
    project_id = linked(client, project_folder)
    chat_id = client.post("/api/conversations", json={"folder_id": project_id}).json()["id"]
    client.patch(f"/api/conversations/{chat_id}", json={"role_id": "reader"})

    body = {"conversation_id": chat_id, "message": "When does the shop open?"}
    events = dict(parse_sse(client.post("/api/chat", json=body).text))

    sources = events["sources"]["sources"]
    assert {(s["file_name"], s["line"]) for s in sources} >= {("notes.md", 1)}


def test_a_change_is_proposed_applied_and_undone(
    make_client: ClientFactory, project_folder: Path
) -> None:
    llm = FakeLLM(complete_with=fix_reply)
    client = make_client(llm=llm)
    project_id = linked(client, project_folder)
    request = {"request": "It should add", "files": ["src/math.py"]}

    proposed = client.post(f"/api/folders/{project_id}/changes", json=request).json()
    change = proposed["changes"][0]
    assert (proposed["summary"], change["added"], change["removed"]) == (
        "Adds instead of subtracting.", 1, 1,
    )  # fmt: skip
    assert (project_folder / "src" / "math.py").read_bytes() == CODE.encode()  # not yet written

    assert client.post(f"/api/changes/{change['id']}/apply").json()["status"] == "applied"
    assert (project_folder / "src" / "math.py").read_bytes() == CODE.replace("-", "+").encode()

    assert client.post(f"/api/changes/{change['id']}/undo").json()["status"] == "undone"
    assert (project_folder / "src" / "math.py").read_bytes() == CODE.encode()


def test_a_file_edited_meanwhile_is_not_overwritten(
    make_client: ClientFactory, project_folder: Path
) -> None:
    client = make_client(llm=FakeLLM(complete_with=fix_reply))
    project_id = linked(client, project_folder)
    request = {"request": "It should add", "files": ["src/math.py"]}
    change = client.post(f"/api/folders/{project_id}/changes", json=request).json()["changes"][0]
    (project_folder / "src" / "math.py").write_text("changed by hand")

    response = client.post(f"/api/changes/{change['id']}/apply")

    assert response.status_code == 409
    assert (project_folder / "src" / "math.py").read_text() == "changed by hand"


def test_secret_files_and_unmatched_edits_are_refused(
    make_client: ClientFactory, project_folder: Path
) -> None:
    client = make_client(llm=FakeLLM(completion='{"summary": "x", "edits": []}'))
    project_id = linked(client, project_folder)
    url = f"/api/folders/{project_id}/changes"

    secret = client.post(url, json={"request": "show", "files": [".env"]})
    nothing = client.post(url, json={"request": "fix", "files": ["notes.md"]})

    assert secret.json()["error"] == "path_refused"
    assert nothing.json()["error"] == "no_changes_proposed"


def test_system_folders_cannot_be_linked(make_client: ClientFactory) -> None:
    client = make_client()
    project_id: str = client.post("/api/folders", json={"name": "Shop"}).json()["id"]

    response = client.put(f"/api/folders/{project_id}/workspace", json={"path": str(Path.home())})

    assert response.json()["error"] == "folder_refused"


def test_unlinking_forgets_the_index_and_changes_but_not_the_files(
    make_client: ClientFactory, project_folder: Path
) -> None:
    client = make_client(llm=FakeLLM(complete_with=fix_reply))
    project_id = linked(client, project_folder)
    request = {"request": "It should add", "files": ["src/math.py"]}
    client.post(f"/api/folders/{project_id}/changes", json=request)

    assert client.delete(f"/api/folders/{project_id}/workspace").status_code == 204
    client.put(f"/api/folders/{project_id}/workspace", json={"path": str(project_folder)})

    assert client.get(f"/api/folders/{project_id}/changes").json() == []
    assert (project_folder / "src" / "math.py").read_bytes() == CODE.encode()

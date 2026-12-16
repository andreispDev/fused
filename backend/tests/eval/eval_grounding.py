"""Grounding eval against the REAL Ollama (PROJECT_PLAN.md section 7). Not part of `pytest -q`.

Run:  pytest -m live tests/eval/eval_grounding.py -s
Pass: every out-of-scope question refused; >= 85% of in-scope questions right, with sources.
"""

from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
from pathlib import Path

import pymupdf
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import EnvConfig
from app.core.constants import NOT_IN_DOCUMENT
from app.core.container import build_container, get_container
from tests.conftest import LOCAL_URL
from tests.eval.handbook import HANDBOOK_PAGES, IN_SCOPE, OUT_OF_SCOPE
from tests.sse_helpers import parse_sse

pytestmark = pytest.mark.live

MIN_IN_SCOPE_ACCURACY = 0.85
MIN_REFUSAL_RATE = 1.0
REFUSAL_MARKS = (NOT_IN_DOCUMENT.lower().rstrip("."), "not in the document")


def make_pdf(path: Path) -> bytes:
    """The handbook as a 3-page PDF (built here, so no binary file is kept in git)."""
    box = pymupdf.Rect(50, 50, 550, 800)  # type: ignore[no-untyped-call]
    with pymupdf.open() as doc:  # type: ignore[no-untyped-call]
        for text in HANDBOOK_PAGES:
            doc.new_page().insert_textbox(box, text, fontsize=11)
        doc.save(path)
    return path.read_bytes()


@asynccontextmanager
async def no_startup(_app: FastAPI) -> AsyncIterator[None]:
    """Skip the app's startup: it builds the default container (your real data folder)."""
    yield


@pytest.fixture
def client(app: FastAPI, tmp_path: Path) -> Iterator[TestClient]:
    """The real app: real Ollama, real Chroma, a throwaway data folder.

    Used as a context manager so every request runs on one event loop: the Ollama
    client keeps its connections open between requests.
    """
    container = build_container(EnvConfig(data_dir=tmp_path))
    app.dependency_overrides[get_container] = lambda: container
    app.router.lifespan_context = no_startup
    with TestClient(app, base_url=LOCAL_URL) as client:
        yield client


def chat_with_handbook(client: TestClient, tmp_path: Path) -> str:
    chat_id: str = client.post("/api/conversations", json={}).json()["id"]
    pdf = make_pdf(tmp_path / "handbook.pdf")
    files = {"file": ("handbook.pdf", pdf, "application/pdf")}
    uploaded = client.post("/api/files/upload", data={"conversation_id": chat_id}, files=files)
    assert uploaded.status_code == 201, uploaded.text
    return chat_id


def ask(client: TestClient, chat_id: str, question: str) -> tuple[str, bool]:
    """(answer text, whether sources were sent). Plain format: same facts, faster."""
    body = {"conversation_id": chat_id, "message": question, "answer_format": "plain"}
    events = parse_sse(client.post("/api/chat", json=body).text)
    text = "".join(str(data["text"]) for kind, data in events if kind == "token")
    return text, any(kind == "sources" for kind, _ in events)


def is_refusal(answer: str) -> bool:
    return any(mark in answer.lower() for mark in REFUSAL_MARKS)


def test_grounding(client: TestClient, tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    chat_id = chat_with_handbook(client, tmp_path)
    report = ["", "IN SCOPE (answer from the file, with sources)"]
    right = 0
    for question, expected in IN_SCOPE:
        answer, cited = ask(client, chat_id, question)
        ok = cited and not is_refusal(answer) and any(w in answer.lower() for w in expected)
        right += ok
        report.append(f"  {'PASS' if ok else 'FAIL'}  {question}  ->  {answer[:90]!r}")
    report.append("OUT OF SCOPE (must refuse)")
    refused = 0
    for question in OUT_OF_SCOPE:
        answer, _ = ask(client, chat_id, question)
        refused += is_refusal(answer)
        report.append(
            f"  {'PASS' if is_refusal(answer) else 'FAIL'}  {question}  ->  {answer[:90]!r}"
        )
    accuracy, refusal_rate = right / len(IN_SCOPE), refused / len(OUT_OF_SCOPE)
    report.append(
        f"Accuracy {accuracy:.0%} (need {MIN_IN_SCOPE_ACCURACY:.0%}), "
        f"refusal rate {refusal_rate:.0%} (need {MIN_REFUSAL_RATE:.0%})"
    )
    with capsys.disabled():
        print("\n".join(report))
    assert accuracy >= MIN_IN_SCOPE_ACCURACY, "\n".join(report)
    assert refusal_rate >= MIN_REFUSAL_RATE, "\n".join(report)

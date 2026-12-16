"""Live eval on a 50-page PDF: far-apart facts, two-page answers and follow-up questions.

Run:  pytest -m live tests/eval/eval_big_file.py -s
Pass: >= 80% right overall, and the question after a refusal is answered.
"""

from pathlib import Path

import pymupdf
import pytest
from fastapi.testclient import TestClient

from tests.eval.big_handbook import ACROSS_PAGES, FAR_APART, FOLLOW_UPS, big_pages
from tests.eval.eval_grounding import ask, is_refusal

pytestmark = pytest.mark.live

MIN_ACCURACY = 0.8


def make_big_pdf(path: Path) -> bytes:
    """The 50-page manual as a PDF (built here, so no binary file is kept in git)."""
    box = pymupdf.Rect(50, 50, 550, 800)  # type: ignore[no-untyped-call]
    with pymupdf.open() as doc:  # type: ignore[no-untyped-call]
        for text in big_pages():
            doc.new_page().insert_textbox(box, text, fontsize=11)
        doc.save(path)
    return path.read_bytes()


def chat_with_manual(client: TestClient, tmp_path: Path) -> str:
    """A new chat with the manual attached and indexed."""
    chat_id: str = client.post("/api/conversations", json={}).json()["id"]
    files = {"file": ("manual.pdf", make_big_pdf(tmp_path / "manual.pdf"), "application/pdf")}
    uploaded = client.post("/api/files/upload", data={"conversation_id": chat_id}, files=files)
    assert uploaded.status_code == 201, uploaded.text
    status = client.get(f"/api/files/{uploaded.json()['file_id']}").json()["status"]
    assert status == "ready", status  # TestClient runs the indexing before it returns
    return chat_id


def has_any(answer: str, words: list[str]) -> bool:
    return any(word in answer.lower() for word in words)


def test_big_file(client: TestClient, tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    report, results = [""], []

    chat_id = chat_with_manual(client, tmp_path)
    report.append("FAR-APART FACTS")
    for question, words in FAR_APART:
        answer, _ = ask(client, chat_id, question)
        results.append(ok := not is_refusal(answer) and has_any(answer, words))
        report.append(f"  {'PASS' if ok else 'FAIL'}  {question}  ->  {answer[:90]!r}")

    report.append("ANSWERS FROM TWO PAGES")
    for question, words in ACROSS_PAGES:
        answer, _ = ask(client, chat_id, question)
        results.append(ok := all(word in answer.lower() for word in words))
        report.append(f"  {'PASS' if ok else 'FAIL'}  {question}  ->  {answer[:90]!r}")

    report.append("FOLLOW-UPS (each in a new chat)")
    after_refusal_ok = True
    for questions, words in FOLLOW_UPS:
        chat_id = chat_with_manual(client, tmp_path)
        answer = ""
        for question in questions:
            answer, _ = ask(client, chat_id, question)
        results.append(ok := not is_refusal(answer) and has_any(answer, words))
        after_refusal_ok = after_refusal_ok and (ok or "wifi" not in questions[0])
        asked = " / ".join(questions)
        report.append(f"  {'PASS' if ok else 'FAIL'}  {asked}  ->  {answer[:90]!r}")

    accuracy = sum(results) / len(results)
    report.append(f"Accuracy {accuracy:.0%} (need {MIN_ACCURACY:.0%})")
    with capsys.disabled():
        print("\n".join(report))
    assert accuracy >= MIN_ACCURACY, "\n".join(report)
    assert after_refusal_ok, "The question after a refusal was not answered.\n" + "\n".join(report)

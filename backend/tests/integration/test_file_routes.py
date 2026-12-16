"""Upload → background indexing → status, through the real routes (fake Ollama and vectors)."""

from collections.abc import Callable
from pathlib import Path

import pymupdf
from fastapi.testclient import TestClient

from app.core.constants import NO_TEXT_PDF_MESSAGE
from app.core.errors import ModelNotPulled
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_vector_store import FakeVectorStore

PDF = "application/pdf"


def pdf_bytes(page_texts: list[str]) -> bytes:
    with pymupdf.open() as document:  # type: ignore[no-untyped-call]
        for text in page_texts:
            page = document.new_page()
            if text:
                page.insert_text((72, 72), text)
        return bytes(document.tobytes())


def upload(
    client: TestClient, name: str, content: bytes, mime: str = PDF, conversation_id: str = ""
) -> tuple[str, dict[str, object]]:
    """Create a chat (unless given), upload into it, return (chat id, response JSON)."""
    chat_id = conversation_id or client.post("/api/conversations", json={}).json()["id"]
    response = client.post(
        "/api/files/upload",
        data={"conversation_id": chat_id},
        files={"file": (name, content, mime)},
    )
    return chat_id, {"status_code": response.status_code, **response.json()}


def test_pdf_is_indexed_and_attached_to_the_chat(
    make_client: Callable[..., TestClient],
) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)

    chat_id, body = upload(client, "cells.pdf", pdf_bytes([f"Page {i} text." for i in range(30)]))

    assert body["status_code"] == 201
    info = client.get(f"/api/files/{body['file_id']}").json()  # indexing ran in the background
    assert info["status"] == "ready"
    assert info["page_count"] == 30
    assert info["chunk_count"] == len(store.chunks_by_file[str(body["file_id"])]) == 30
    assert client.get(f"/api/conversations/{chat_id}").json()["active_file"]["id"] == info["id"]


def test_scanned_pdf_ends_in_a_clear_error(make_client: Callable[..., TestClient]) -> None:
    client = make_client()

    _, body = upload(client, "scan.pdf", pdf_bytes(["", ""]))

    info = client.get(f"/api/files/{body['file_id']}").json()
    assert (info["status"], info["error_msg"]) == ("error", NO_TEXT_PDF_MESSAGE)


def test_missing_embedding_model_is_reported_on_the_file(
    make_client: Callable[..., TestClient],
) -> None:
    client = make_client(embedder=FakeEmbedder(error=ModelNotPulled("nomic-embed-text")))

    _, body = upload(client, "notes.txt", b"Some notes.", mime="text/plain")

    info = client.get(f"/api/files/{body['file_id']}").json()
    assert info["status"] == "error"
    assert "ollama pull nomic-embed-text" in info["error_msg"]


def test_unsupported_type_is_rejected(make_client: Callable[..., TestClient]) -> None:
    _, body = upload(make_client(), "virus.exe", b"MZ", mime="application/x-msdownload")

    assert (body["status_code"], body["error"]) == (415, "unsupported_file_type")


def test_wrong_mime_for_the_extension_is_rejected(make_client: Callable[..., TestClient]) -> None:
    _, body = upload(make_client(), "report.pdf", b"<html>", mime="text/html")

    assert body["status_code"] == 415


def test_file_over_the_size_limit_is_rejected_and_not_kept(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    _, body = upload(make_client(), "big.txt", b"x" * (1024 * 1024 + 1), mime="text/plain")

    assert (body["status_code"], body["error"]) == (413, "file_too_large")
    assert list((tmp_path / "uploads").iterdir()) == []


def test_a_new_upload_replaces_the_old_file(make_client: Callable[..., TestClient]) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, first = upload(client, "a.txt", b"First.", mime="text/plain")

    _, second = upload(client, "b.txt", b"Second.", mime="text/plain", conversation_id=chat_id)

    assert client.get(f"/api/files/{first['file_id']}").status_code == 404
    assert list(store.chunks_by_file) == [second["file_id"]]


def test_detaching_goes_back_to_general_mode_and_deletes_the_file(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, body = upload(client, "a.txt", b"Text.", mime="text/plain")

    assert client.delete(f"/api/conversations/{chat_id}/file").status_code == 204

    assert client.get(f"/api/conversations/{chat_id}").json()["active_file"] is None
    assert client.get(f"/api/files/{body['file_id']}").status_code == 404
    assert store.chunks_by_file == {}
    assert list((tmp_path / "uploads").iterdir()) == []


def test_deleting_the_chat_deletes_its_file(make_client: Callable[..., TestClient]) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, body = upload(client, "a.txt", b"Text.", mime="text/plain")

    assert client.delete(f"/api/conversations/{chat_id}").status_code == 204

    assert client.get(f"/api/files/{body['file_id']}").status_code == 404
    assert store.chunks_by_file == {}


def test_upload_into_a_missing_chat_is_404(make_client: Callable[..., TestClient]) -> None:
    _, body = upload(make_client(), "a.txt", b"Text.", mime="text/plain", conversation_id="nope")

    assert body["status_code"] == 404

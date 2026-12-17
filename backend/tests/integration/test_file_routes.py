"""Upload → background indexing → status, through the real routes (fake Ollama and vectors)."""

from collections.abc import Callable
from pathlib import Path

import pymupdf
from fastapi.testclient import TestClient

from app.core.constants import NO_TEXT_PDF_MESSAGE, VISION_MODEL
from app.core.errors import ModelNotPulled
from app.domain.models import ChatTurn
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_llm import FakeLLM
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
    assert client.get(f"/api/conversations/{chat_id}").json()["files"][0]["id"] == info["id"]


def read_pictures(messages: list[ChatTurn]) -> str:
    """A fake vision model: it 'reads' any message that carries a picture."""
    return "Text read from the picture." if messages[-1].images else "Fake Title"


def test_scanned_pdf_is_read_by_the_vision_model(make_client: Callable[..., TestClient]) -> None:
    llm = FakeLLM(complete_with=read_pictures)
    client = make_client(llm=llm)

    _, body = upload(client, "scan.pdf", pdf_bytes(["", ""]))

    info = client.get(f"/api/files/{body['file_id']}").json()
    assert (info["status"], info["page_count"]) == ("ready", 2)
    vision_calls = [options for messages, options in llm.complete_calls if messages[-1].images]
    assert [options.model for options in vision_calls] == [VISION_MODEL, VISION_MODEL]


def test_scan_with_nothing_on_it_ends_in_a_clear_error(
    make_client: Callable[..., TestClient],
) -> None:
    client = make_client(llm=FakeLLM(completion=""))

    _, body = upload(client, "scan.pdf", pdf_bytes(["", ""]))

    info = client.get(f"/api/files/{body['file_id']}").json()
    assert (info["status"], info["error_msg"]) == ("error", NO_TEXT_PDF_MESSAGE)


def png_bytes() -> bytes:
    pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 40, 20), False)  # type: ignore
    pixmap.clear_with(255)  # type: ignore[no-untyped-call]
    return bytes(pixmap.tobytes("png"))  # type: ignore[no-untyped-call]


def test_picture_is_read_by_the_vision_model(make_client: Callable[..., TestClient]) -> None:
    llm = FakeLLM(complete_with=read_pictures)
    client = make_client(llm=llm)

    _, body = upload(client, "notes.png", png_bytes(), mime="image/png")

    info = client.get(f"/api/files/{body['file_id']}").json()
    assert (info["status"], info["page_count"], info["chunk_count"]) == ("ready", 1, 1)


def test_code_file_is_read_as_text(make_client: Callable[..., TestClient]) -> None:
    client = make_client()

    _, body = upload(client, "app.py", b"def add(a, b):\n    return a + b\n", mime="text/x-python")

    assert client.get(f"/api/files/{body['file_id']}").json()["status"] == "ready"


def test_picture_whose_bytes_are_not_an_image_is_refused(
    make_client: Callable[..., TestClient],
) -> None:
    _, body = upload(make_client(), "fake.png", b"MZ\x90\x00 not a picture", mime="image/png")

    assert body["status_code"] == 415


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


def test_a_new_upload_is_added_beside_the_others(make_client: Callable[..., TestClient]) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, first = upload(client, "a.txt", b"First.", mime="text/plain")

    _, second = upload(client, "b.txt", b"Second.", mime="text/plain", conversation_id=chat_id)

    files = client.get(f"/api/conversations/{chat_id}").json()["files"]
    assert [f["id"] for f in files] == [first["file_id"], second["file_id"]]
    assert set(store.chunks_by_file) == {first["file_id"], second["file_id"]}


def test_twenty_files_are_all_read_one_after_another(
    make_client: Callable[..., TestClient],
) -> None:
    client = make_client(store=FakeVectorStore())
    chat_id = client.post("/api/conversations", json={}).json()["id"]

    for i in range(20):
        upload(client, f"n{i}.txt", f"Note {i}.".encode(), "text/plain", chat_id)

    files = client.get(f"/api/conversations/{chat_id}").json()["files"]
    assert [f["original_name"] for f in files] == [f"n{i}.txt" for i in range(20)]
    assert {f["status"] for f in files} == {"ready"}


def test_a_failing_file_in_the_middle_leaves_the_others_ready(
    make_client: Callable[..., TestClient],
) -> None:
    client = make_client(llm=FakeLLM(completion=""), store=FakeVectorStore())
    chat_id, _ = upload(client, "a.txt", b"First.", mime="text/plain")
    upload(client, "scan.pdf", pdf_bytes(["", ""]), conversation_id=chat_id)  # nothing to read
    upload(client, "c.txt", b"Third.", mime="text/plain", conversation_id=chat_id)

    files = client.get(f"/api/conversations/{chat_id}").json()["files"]
    assert [f["status"] for f in files] == ["ready", "error", "ready"]


def test_the_same_file_twice_in_one_chat_is_refused(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    client = make_client(store=FakeVectorStore())
    chat_id, _ = upload(client, "a.txt", b"Same text.", mime="text/plain")

    _, again = upload(client, "copy.txt", b"Same text.", "text/plain", chat_id)

    assert (again["status_code"], again["error"]) == (409, "file_already_added")
    assert len(list((tmp_path / "uploads").iterdir())) == 1  # the copy was not kept


def test_removing_one_file_keeps_the_others(make_client: Callable[..., TestClient]) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, first = upload(client, "a.txt", b"First.", mime="text/plain")
    _, second = upload(client, "b.txt", b"Second.", mime="text/plain", conversation_id=chat_id)

    response = client.delete(f"/api/conversations/{chat_id}/files/{first['file_id']}")

    assert response.status_code == 204
    files = client.get(f"/api/conversations/{chat_id}").json()["files"]
    assert [f["id"] for f in files] == [second["file_id"]]
    assert list(store.chunks_by_file) == [second["file_id"]]


def test_a_file_of_another_chat_cannot_be_removed(make_client: Callable[..., TestClient]) -> None:
    client = make_client(store=FakeVectorStore())
    _, body = upload(client, "a.txt", b"Mine.", mime="text/plain")
    other = client.post("/api/conversations", json={}).json()["id"]

    response = client.delete(f"/api/conversations/{other}/files/{body['file_id']}")

    assert response.status_code == 404
    assert client.get(f"/api/files/{body['file_id']}").status_code == 200


def test_detaching_goes_back_to_general_mode_and_deletes_the_file(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, body = upload(client, "a.txt", b"Text.", mime="text/plain")

    assert client.delete(f"/api/conversations/{chat_id}/files").status_code == 204

    assert client.get(f"/api/conversations/{chat_id}").json()["files"] == []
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

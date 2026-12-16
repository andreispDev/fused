"""Settings → Data & Privacy: clear chats, delete files, re-index, auto-delete."""

from collections.abc import Callable
from dataclasses import replace
from datetime import timedelta

from fastapi.testclient import TestClient

from app.core.container import Container, get_container
from app.domain.models import utc_now
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_vector_store import FakeVectorStore
from tests.integration.test_file_routes import pdf_bytes, upload

Client = Callable[..., TestClient]


def test_clear_all_conversations(make_client: Client) -> None:
    client = make_client()
    client.post("/api/conversations", json={})
    client.post("/api/conversations", json={})

    assert client.delete("/api/conversations").status_code == 204
    assert client.get("/api/conversations").json() == []


def test_delete_all_files_back_to_general_mode(make_client: Client) -> None:
    store = FakeVectorStore()
    client = make_client(store=store)
    chat_id, body = upload(client, "a.pdf", pdf_bytes(["Some text."]))

    assert client.delete("/api/files").status_code == 204

    assert client.get(f"/api/files/{body['file_id']}").status_code == 404
    assert client.get(f"/api/conversations/{chat_id}").json()["active_file"] is None
    assert store.chunks_by_file.get(str(body["file_id"]), []) == []


def test_reindex_uses_the_new_embedding_model(make_client: Client) -> None:
    embedder = FakeEmbedder()
    client = make_client(embedder=embedder)
    _, body = upload(client, "a.pdf", pdf_bytes(["Some text."]))
    client.put("/api/settings", json={"model": {"embedding_model": "mxbai-embed-large"}})

    assert client.post("/api/files/reindex").json() == {"queued": 1}

    assert client.get(f"/api/files/{body['file_id']}").json()["status"] == "ready"
    assert embedder.models == ["nomic-embed-text", "mxbai-embed-large"]


async def test_auto_delete_removes_only_files_older_than_the_setting(make_client: Client) -> None:
    client = make_client()
    _, old = upload(client, "old.pdf", pdf_bytes(["Old."]))
    _, new = upload(client, "new.pdf", pdf_bytes(["New."]))
    container: Container = client.app.dependency_overrides[get_container]()  # type: ignore[attr-defined]
    repo = container.maintenance._files  # noqa: SLF001 - backdate one upload
    record = repo.get(str(old["file_id"]))
    assert record is not None
    repo.save(replace(record, created_at=utc_now() - timedelta(days=8)))
    container.settings.update({"document": {"auto_delete_days": 7}})

    assert await container.maintenance.delete_expired() == 1
    assert client.get(f"/api/files/{old['file_id']}").status_code == 404
    assert client.get(f"/api/files/{new['file_id']}").status_code == 200

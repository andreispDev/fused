"""Notes and tasks through the routes, the Today view, and deleting a project."""

from collections.abc import Callable
from datetime import UTC, date, datetime, timedelta

from fastapi.testclient import TestClient

ClientFactory = Callable[..., TestClient]


def project(client: TestClient) -> str:
    folder_id: str = client.post("/api/folders", json={"name": "School"}).json()["id"]
    return folder_id


def test_notes_are_written_changed_and_deleted(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id = project(client)

    note = client.post(f"/api/folders/{folder_id}/notes", json={"body": "# Exam\nChapter 3"})
    assert note.json()["title"] == "Untitled note"
    note_id = note.json()["id"]
    changed = client.patch(f"/api/notes/{note_id}", json={"title": "Exam"}).json()

    assert (changed["title"], changed["body"]) == ("Exam", "# Exam\nChapter 3")
    assert client.delete(f"/api/notes/{note_id}").status_code == 204
    assert client.get(f"/api/folders/{folder_id}/notes").json() == []


def test_a_task_reminder_needs_a_time_zone(make_client: ClientFactory) -> None:
    client = make_client()
    body = {"title": "Study", "remind_at": "2026-12-18T09:00:00"}

    response = client.post(f"/api/folders/{project(client)}/tasks", json=body)

    assert response.status_code == 422


def test_today_shows_overdue_due_and_upcoming(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id, today = project(client), date.today()
    soon = (datetime.now(UTC) + timedelta(hours=2)).isoformat()
    for title, due in (("Old", today - timedelta(days=1)), ("Now", today)):
        client.post(f"/api/folders/{folder_id}/tasks", json={"title": title, "due_date": str(due)})
    client.post(f"/api/folders/{folder_id}/tasks", json={"title": "Later", "remind_at": soon})

    view = client.get("/api/today", params={"local_date": str(today)}).json()

    assert [t["title"] for t in view["overdue"]] == ["Old"]
    assert [t["title"] for t in view["due_today"]] == ["Now"]
    assert [t["title"] for t in view["upcoming_reminders"]] == ["Later"]


def test_a_due_reminder_is_shown_once(make_client: ClientFactory) -> None:
    client = make_client()
    past = (datetime.now(UTC) - timedelta(seconds=5)).isoformat()
    body = {"title": "Study", "remind_at": past}
    task_id = client.post(f"/api/folders/{project(client)}/tasks", json=body).json()["id"]

    [reminder] = client.get("/api/reminders/due").json()
    client.post(f"/api/reminders/{task_id}/shown")

    assert (reminder["task_id"], reminder["missed"]) == (task_id, False)
    assert client.get("/api/reminders/due").json() == []


def test_a_done_task_does_not_remind(make_client: ClientFactory) -> None:
    client = make_client()
    past = (datetime.now(UTC) - timedelta(seconds=5)).isoformat()
    body = {"title": "Study", "remind_at": past}
    task_id = client.post(f"/api/folders/{project(client)}/tasks", json=body).json()["id"]

    client.patch(f"/api/tasks/{task_id}", json={"done": True})

    assert client.get("/api/reminders/due").json() == []


def test_deleting_a_project_deletes_its_notes_and_tasks(make_client: ClientFactory) -> None:
    client = make_client()
    folder_id = project(client)
    note_id = client.post(f"/api/folders/{folder_id}/notes", json={"title": "A"}).json()["id"]
    task_id = client.post(f"/api/folders/{folder_id}/tasks", json={"title": "B"}).json()["id"]

    client.delete(f"/api/folders/{folder_id}")

    assert client.patch(f"/api/notes/{note_id}", json={"title": "x"}).status_code == 404
    assert client.patch(f"/api/tasks/{task_id}", json={"done": True}).status_code == 404

"""Letters, templates (upload, mark a field, Writer suggestions, fill) and Office export."""

import io
import json
from collections.abc import Callable

from docx import Document
from fastapi.testclient import TestClient

from tests.fakes.fake_llm import FakeLLM

ClientFactory = Callable[..., TestClient]
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def docx_bytes(*lines: str) -> bytes:
    document = Document()
    for line in lines:
        document.add_paragraph(line)
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


def upload(client: TestClient, data: bytes, name: str = "Leave.docx") -> dict[str, object]:
    response = client.post("/api/templates", files={"file": (name, data, DOCX)})
    assert response.status_code == 201, response.text
    body: dict[str, object] = response.json()
    return body


def paragraphs(data: bytes) -> list[str]:
    return [p.text for p in Document(io.BytesIO(data)).paragraphs]


def test_letters_are_written_changed_and_deleted(make_client: ClientFactory) -> None:
    client = make_client()
    letter = client.post("/api/letters", json={"html": "<p>Hello</p>"}).json()
    assert letter["title"] == "Untitled letter"

    changed = client.patch(f"/api/letters/{letter['id']}", json={"title": "Leave"}).json()

    assert (changed["title"], changed["html"]) == ("Leave", "<p>Hello</p>")
    assert client.delete(f"/api/letters/{letter['id']}").status_code == 204
    assert client.get("/api/letters").json() == []


def test_a_template_is_filled_from_the_values_sent(make_client: ClientFactory) -> None:
    client = make_client()
    template = upload(client, docx_bytes("Dear {{name}},", "Days: {{days}}"))
    assert template["fields"] == ["name", "days"]

    response = client.post(
        f"/api/templates/{template['id']}/fill", json={"values": {"name": "Ana", "days": ""}}
    )

    assert response.headers["content-type"] == DOCX
    assert "Leave.docx" in response.headers["content-disposition"]
    assert paragraphs(response.content) == ["Dear Ana,", "Days: {{days}}"]


def test_text_can_be_marked_as_a_field_once(make_client: ClientFactory) -> None:
    client = make_client()
    template = upload(client, docx_bytes("Dear Mr. Reyes,"))
    assert client.get(f"/api/templates/{template['id']}/text").json() == {
        "paragraphs": ["Dear Mr. Reyes,"]
    }

    marked = client.post(
        f"/api/templates/{template['id']}/fields", json={"text": "Mr. Reyes", "field": "name"}
    )
    missing = client.post(
        f"/api/templates/{template['id']}/fields", json={"text": "Nowhere", "field": "x"}
    )

    assert marked.json()["fields"] == ["name"]
    assert missing.status_code == 422


def test_the_writer_suggests_only_the_templates_own_fields(make_client: ClientFactory) -> None:
    reply = json.dumps({"values": {"name": " Ana ", "salary": "999", "days": ""}})
    llm = FakeLLM(completion=reply)
    client = make_client(llm=llm)
    template = upload(client, docx_bytes("Dear {{name}}, {{days}} days"))

    response = client.post(
        f"/api/templates/{template['id']}/suggest", json={"request": "Leave letter for Ana"}
    )

    assert response.json() == {"values": {"name": "Ana"}}
    messages, options = llm.complete_calls[-1]
    assert options.json_mode is True
    assert "Leave letter for Ana" in messages[-1].content


def test_only_word_files_are_templates(make_client: ClientFactory) -> None:
    client = make_client()
    text = client.post("/api/templates", files={"file": ("a.txt", b"hi", "text/plain")})
    fake = client.post("/api/templates", files={"file": ("a.docx", b"not word", DOCX)})

    assert text.status_code == 415
    assert fake.status_code == 422


def test_deleting_a_template_removes_it(make_client: ClientFactory) -> None:
    client = make_client()
    template = upload(client, docx_bytes("{{a}}"))

    assert client.delete(f"/api/templates/{template['id']}").status_code == 204
    assert client.get("/api/templates").json() == []
    assert (
        client.post(f"/api/templates/{template['id']}/fill", json={"values": {}}).status_code == 404
    )


def test_word_and_excel_export(make_client: ClientFactory) -> None:
    client = make_client()
    blocks = [{"kind": "paragraph", "runs": [{"text": "Hi", "bold": True}]}]

    word = client.post("/api/export/word", json={"title": "My / letter?", "blocks": blocks})
    excel = client.post("/api/export/excel", json={"tables": [[["A"], ["1"]]]})

    assert paragraphs(word.content) == ["Hi"]
    assert "My%20letter.docx" in word.headers["content-disposition"]
    assert excel.headers["content-type"].startswith("application/vnd.openxmlformats")


def test_forgot_pin_reset_deletes_letters_and_templates(make_client: ClientFactory) -> None:
    client = make_client()
    client.post("/api/letters", json={"title": "Private"})
    upload(client, docx_bytes("{{a}}"))
    client.post("/api/lock/enable", json={"pin": "2468"})

    client.post("/api/lock/reset")

    assert client.get("/api/letters").json() == []
    assert client.get("/api/templates").json() == []

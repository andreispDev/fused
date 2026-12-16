"""Host allow-list, security headers, rate limit and upload content checks."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.api.rate_limit import FixedWindowLimiter
from app.services.file_service import content_matches
from tests.integration.test_file_routes import upload

Client = Callable[..., TestClient]


def test_unknown_host_is_refused(make_client: Client) -> None:
    client = make_client()

    response = client.get("/api/health", headers={"Host": "evil.example"})

    assert response.status_code == 400


def test_responses_carry_security_headers(make_client: Client) -> None:
    response = make_client().get("/api/health")

    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["cache-control"] == "no-store"


def test_limiter_resets_each_window() -> None:
    now = [0.0]
    limiter = FixedWindowLimiter(limit=2, window_seconds=60, clock=lambda: now[0])

    assert [limiter.allow("me") for _ in range(3)] == [True, True, False]
    assert limiter.allow("someone else") is True
    now[0] = 61
    assert limiter.allow("me") is True


def test_renamed_program_is_not_a_pdf(make_client: Client) -> None:
    _, body = upload(make_client(), "notes.pdf", b"MZ\x90\x00 not a pdf")

    assert body["status_code"] == 415
    assert body["error"] == "file_content_mismatch"


def test_file_signatures() -> None:
    assert content_matches(".pdf", b"%PDF-1.7 ...")
    assert content_matches(".docx", b"PK\x03\x04rest")
    assert not content_matches(".xlsx", b"%PDF-1.7")
    assert content_matches(".txt", "Hello, café".encode())
    assert not content_matches(".csv", b"a,b\x00\x00")

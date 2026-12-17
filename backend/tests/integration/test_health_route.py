"""GET /api/health and the shared AppError handler, using the fake container."""

from collections.abc import Callable

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.errors import OllamaUnavailable
from tests.conftest import LOCAL_URL


def test_health_reports_ollama_true_when_up(make_client: Callable[..., TestClient]) -> None:
    response = make_client(ollama_up=True).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"ok": True, "ollama": True, "desktop": False}


def test_health_reports_ollama_false_when_down(make_client: Callable[..., TestClient]) -> None:
    response = make_client(ollama_up=False).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"ok": True, "ollama": False, "desktop": False}


def test_app_error_becomes_json_with_its_status_code(app: FastAPI) -> None:
    @app.get("/api/_boom")
    async def boom() -> None:
        raise OllamaUnavailable()

    response = TestClient(app, base_url=LOCAL_URL).get("/api/_boom")

    assert response.status_code == 503
    assert response.json()["error"] == "ollama_unavailable"
    assert "Ollama" in response.json()["message"]


def test_cors_allows_the_vite_dev_server(make_client: Callable[..., TestClient]) -> None:
    response = make_client().options(
        "/api/health",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )

    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"

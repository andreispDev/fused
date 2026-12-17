"""The desktop server: screens and API from one local address."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import get_config
from app.core.container import get_container
from app.desktop import build_desktop_app, build_ui_app
from tests.conftest import LOCAL_URL, make_test_container

PAGE = "<!doctype html><title>Train of Thoughts</title>"


def desktop_client(app: FastAPI, tmp_path: Path) -> TestClient:
    container = make_test_container(tmp_path)
    app.dependency_overrides[get_container] = lambda: container
    ui_dir = tmp_path / "ui"
    ui_dir.mkdir()
    (ui_dir / "index.html").write_text(PAGE, encoding="utf-8")
    ui = build_ui_app(ui_dir, get_config().allowed_host_list)
    return TestClient(build_desktop_app(app, ui), base_url=LOCAL_URL)


def test_root_serves_the_screens_with_their_own_security_policy(
    app: FastAPI, tmp_path: Path
) -> None:
    response = desktop_client(app, tmp_path).get("/")

    assert response.status_code == 200
    assert response.text == PAGE
    assert response.headers["content-security-policy"].startswith("default-src 'self'")


def test_api_paths_go_to_the_api(app: FastAPI, tmp_path: Path) -> None:
    response = desktop_client(app, tmp_path).get("/api/health")

    assert response.json() == {"ok": True, "ollama": True, "desktop": False}
    assert response.headers["content-security-policy"].startswith("default-src 'none'")


def test_screens_refuse_other_host_names(app: FastAPI, tmp_path: Path) -> None:
    response = desktop_client(app, tmp_path).get("/", headers={"host": "evil.example"})

    assert response.status_code == 400

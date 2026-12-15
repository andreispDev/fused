"""Shared test setup: a container built from fakes, so no Ollama is needed."""

from collections.abc import Callable, Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.container import Container, get_container
from app.main import create_app
from app.services.health_service import HealthService
from tests.fakes.fake_health_probe import FakeHealthProbe


def make_test_container(ollama_up: bool = True) -> Container:
    """Wire real services to fake providers."""
    return Container(health=HealthService(FakeHealthProbe(reachable=ollama_up)))


@pytest.fixture
def app() -> Iterator[FastAPI]:
    """A fresh app per test; dependency overrides are cleared afterwards."""
    application = create_app()
    yield application
    application.dependency_overrides.clear()


@pytest.fixture
def make_client(app: FastAPI) -> Callable[..., TestClient]:
    """Build a TestClient whose container uses fakes."""

    def _make(ollama_up: bool = True) -> TestClient:
        container = make_test_container(ollama_up)
        app.dependency_overrides[get_container] = lambda: container
        return TestClient(app)

    return _make

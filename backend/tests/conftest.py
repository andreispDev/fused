"""Shared test setup: an in-memory database and fake providers, so no Ollama is needed."""

from collections.abc import Callable, Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, create_engine

from app.core.container import Container, Providers, get_container, wire_services
from app.db import tables  # noqa: F401  (registers tables)
from app.db.engine import SessionFactory, make_session_factory
from app.main import create_app
from tests.fakes.fake_health_probe import FakeHealthProbe
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_model_catalog import FakeModelCatalog


def make_sessions() -> SessionFactory:
    """A fresh in-memory SQLite database shared by all threads of one test."""
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)
    return make_session_factory(engine)


def make_test_container(llm: FakeLLM | None = None, ollama_up: bool = True) -> Container:
    """Real services and repositories, fake providers."""
    fake_llm = llm or FakeLLM()
    providers = Providers(
        llm=fake_llm,
        loader=fake_llm,
        models=FakeModelCatalog(),
        ollama_probe=FakeHealthProbe(reachable=ollama_up),
    )
    return wire_services(make_sessions(), providers)


@pytest.fixture
def sessions() -> SessionFactory:
    """In-memory database for repository and service tests."""
    return make_sessions()


@pytest.fixture
def app() -> Iterator[FastAPI]:
    """A fresh app per test; dependency overrides are cleared afterwards."""
    application = create_app()
    yield application
    application.dependency_overrides.clear()


@pytest.fixture
def make_client(app: FastAPI) -> Callable[..., TestClient]:
    """Build a TestClient whose container uses fakes."""

    def _make(llm: FakeLLM | None = None, ollama_up: bool = True) -> TestClient:
        container = make_test_container(llm=llm, ollama_up=ollama_up)
        app.dependency_overrides[get_container] = lambda: container
        return TestClient(app)

    return _make

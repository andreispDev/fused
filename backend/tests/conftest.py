"""Shared test setup: an in-memory database and fake providers, so no Ollama is needed."""

import tempfile
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, create_engine

from app.core.config import EnvConfig
from app.core.container import Container, Providers, get_container, wire_services
from app.db import tables  # noqa: F401  (registers tables)
from app.db.engine import SessionFactory, make_session_factory
from app.main import create_app
from app.providers.crypto.aes_crypto import AesGcmCrypto
from tests.fakes.fake_dashboard import FakeModelRuntime, FakeSystemMonitor
from tests.fakes.fake_embedder import FakeEmbedder
from tests.fakes.fake_fact_index import FakeFactIndex
from tests.fakes.fake_grammar_checker import FakeGrammarChecker
from tests.fakes.fake_health_probe import FakeHealthProbe
from tests.fakes.fake_language_detector import FakeLanguageDetector
from tests.fakes.fake_llm import FakeCloud, FakeLLM
from tests.fakes.fake_model_catalog import FakeModelCatalog
from tests.fakes.fake_vector_store import FakeVectorStore

LOCAL_URL = "http://localhost"  # TrustedHostMiddleware refuses TestClient's default "testserver"


def make_sessions() -> SessionFactory:
    """A fresh in-memory SQLite database shared by all threads of one test."""
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)
    return make_session_factory(engine)


def make_test_container(  # noqa: PLR0913  (one optional fake per provider)
    data_dir: Path | None = None,
    llm: FakeLLM | None = None,
    ollama_up: bool = True,
    embedder: FakeEmbedder | None = None,
    store: FakeVectorStore | None = None,
    sessions: SessionFactory | None = None,
) -> Container:
    """Real services, repositories and parsers; fake providers; uploads in a temp folder."""
    fake_llm = llm or FakeLLM()
    providers = Providers(
        llm=fake_llm,
        loader=fake_llm,
        models=FakeModelCatalog(),
        ollama_probe=FakeHealthProbe(reachable=ollama_up),
        embedder=embedder or FakeEmbedder(),
        store=store or FakeVectorStore(),
        facts=FakeFactIndex(),
        detector=FakeLanguageDetector(),
        grammar=FakeGrammarChecker(),
        runtime=FakeModelRuntime(),
        system=FakeSystemMonitor(),
        crypto=AesGcmCrypto(),
        make_cloud=lambda _key: FakeCloud(),
    )
    cfg = EnvConfig(data_dir=data_dir or Path(tempfile.mkdtemp()), max_upload_mb=1)
    return wire_services(sessions or make_sessions(), providers, cfg)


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
def make_client(app: FastAPI, tmp_path: Path) -> Callable[..., TestClient]:
    """Build a TestClient whose container uses fakes (upload limit: 1 MB)."""

    def _make(
        llm: FakeLLM | None = None,
        ollama_up: bool = True,
        embedder: FakeEmbedder | None = None,
        store: FakeVectorStore | None = None,
        sessions: SessionFactory | None = None,
    ) -> TestClient:
        container = make_test_container(tmp_path, llm, ollama_up, embedder, store, sessions)
        app.dependency_overrides[get_container] = lambda: container
        return TestClient(app, base_url=LOCAL_URL)

    return _make

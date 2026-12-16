"""Shared setup for the live evals: the real app on a throwaway data folder."""

from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import EnvConfig
from app.core.container import build_container, get_container
from tests.conftest import LOCAL_URL


@asynccontextmanager
async def no_startup(_app: FastAPI) -> AsyncIterator[None]:
    """Skip the app's startup: it builds the default container (your real data folder)."""
    yield


@pytest.fixture
def client(app: FastAPI, tmp_path: Path) -> Iterator[TestClient]:
    """The real app: real Ollama, real Chroma, a throwaway data folder.

    Used as a context manager so every request runs on one event loop: the Ollama
    client keeps its connections open between requests.
    """
    container = build_container(EnvConfig(data_dir=tmp_path))
    app.dependency_overrides[get_container] = lambda: container
    app.router.lifespan_context = no_startup
    with TestClient(app, base_url=LOCAL_URL) as client:
        yield client

"""Database engine and session factory."""

from collections.abc import Callable
from pathlib import Path

from sqlalchemy import Engine
from sqlmodel import Session, SQLModel, create_engine

from app.core.constants import SQLITE_FILENAME
from app.db import tables  # noqa: F401  (registers the tables with SQLModel.metadata)
from app.db.migrations import add_missing_columns, run_steps

SessionFactory = Callable[[], Session]


def sqlite_url(data_dir: Path) -> str:
    """URL of the app database inside the data folder (created if missing)."""
    data_dir.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{(data_dir / SQLITE_FILENAME).as_posix()}"


def create_db_engine(url: str) -> Engine:
    """Create the engine and make sure all tables exist."""
    # FastAPI runs sync code in worker threads, so one connection may be used by several threads.
    engine = create_engine(url, connect_args={"check_same_thread": False})
    SQLModel.metadata.create_all(engine)
    add_missing_columns(engine)
    run_steps(engine)
    return engine


def make_session_factory(engine: Engine) -> SessionFactory:
    """A function that opens a new session; objects stay readable after commit."""
    return lambda: Session(engine, expire_on_commit=False)

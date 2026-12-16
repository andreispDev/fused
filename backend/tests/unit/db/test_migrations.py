"""Older database files get the columns added since they were made."""

from pathlib import Path

from sqlalchemy import create_engine, inspect, text

from app.db.engine import create_db_engine


def test_adds_new_columns_and_keeps_old_rows(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'old.db').as_posix()}"
    old = create_engine(url)
    with old.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE conversation (id VARCHAR PRIMARY KEY, title VARCHAR, "
                "active_file_id VARCHAR, created_at DATETIME, updated_at DATETIME)"
            )
        )
        connection.execute(
            text("INSERT INTO conversation VALUES ('c1', 'Old', NULL, '2026-01-01', '2026-01-01')")
        )
    old.dispose()

    engine = create_db_engine(url)

    columns = {c["name"] for c in inspect(engine).get_columns("conversation")}
    assert {"pinned", "folder_id"} <= columns
    with engine.connect() as connection:
        row = connection.execute(text("SELECT title, pinned, folder_id FROM conversation")).one()
    assert tuple(row) == ("Old", 0, None)

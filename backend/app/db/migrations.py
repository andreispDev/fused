"""Bring an older database file up to date: new columns, then numbered one-time steps."""

from collections.abc import Callable
from typing import Any

from sqlalchemy import Column, Connection, Engine, inspect, text
from sqlmodel import SQLModel


def _sql_literal(value: Any) -> str:
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, int | float):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def _add_column_sql(engine: Engine, table: str, column: Column[Any]) -> str:
    sql_type = column.type.compile(engine.dialect)
    default = getattr(column.default, "arg", None)
    suffix = f" DEFAULT {_sql_literal(default)}" if default is not None else ""
    return f'ALTER TABLE "{table}" ADD COLUMN "{column.name}" {sql_type}{suffix}'


def add_missing_columns(engine: Engine) -> None:
    """create_all makes new tables but never new columns, so add those to existing tables."""
    inspector = inspect(engine)
    with engine.begin() as connection:
        for table in SQLModel.metadata.sorted_tables:
            if not inspector.has_table(table.name):
                continue
            existing = {column["name"] for column in inspector.get_columns(table.name)}
            for column in table.columns:
                if column.name not in existing:
                    connection.execute(text(_add_column_sql(engine, table.name, column)))


def _has_column(connection: Connection, table: str, column: str) -> bool:
    return any(c["name"] == column for c in inspect(connection).get_columns(table))


def _files_belong_to_chats(connection: Connection) -> None:
    """v2 step 1: a chat holds many files, so each file names its chat (not the other way)."""
    if not _has_column(connection, "conversation", "active_file_id"):
        return  # a new database never had the old column
    connection.execute(
        text(
            "UPDATE file SET conversation_id = (SELECT c.id FROM conversation c "
            "WHERE c.active_file_id = file.id) WHERE conversation_id IS NULL"
        )
    )
    connection.execute(text('ALTER TABLE "conversation" DROP COLUMN "active_file_id"'))


# Run in order, once each. The database remembers how many ran (SQLite's user_version).
STEPS: list[Callable[[Connection], None]] = [_files_belong_to_chats]


def run_steps(engine: Engine) -> None:
    """Run the one-time steps this database has not had yet."""
    with engine.begin() as connection:
        done = int(connection.execute(text("PRAGMA user_version")).scalar() or 0)
        for step in STEPS[done:]:
            step(connection)
        connection.execute(text(f"PRAGMA user_version = {len(STEPS)}"))

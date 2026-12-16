"""Bring an older database file up to date with the current tables."""

from typing import Any

from sqlalchemy import Column, Engine, inspect, text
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

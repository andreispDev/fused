"""SQLite drops timezones; we store UTC and add the zone back when reading."""

from datetime import UTC, datetime


def as_utc(value: datetime) -> datetime:
    """Mark a naive datetime from SQLite as UTC."""
    return value if value.tzinfo else value.replace(tzinfo=UTC)

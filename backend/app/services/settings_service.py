"""Reads and updates user settings (stored as one JSON value per group)."""

import json
import logging
from typing import Any

from pydantic import ValidationError

from app.core.errors import InvalidSettings
from app.domain.interfaces import SettingsRepository
from app.schemas.settings import UserSettings

logger = logging.getLogger(__name__)


def _merge(current: dict[str, Any], changes: dict[str, Any]) -> dict[str, Any]:
    """Apply a partial update one group deep: {"model": {"chat_model": "x"}}."""
    merged = dict(current)
    for key, value in changes.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = {**merged[key], **value}
        else:
            merged[key] = value
    return merged


def _describe(error: ValidationError) -> str:
    first = error.errors()[0]
    location = ".".join(str(part) for part in first["loc"])
    return f"Invalid setting '{location}': {first['msg']}"


class SettingsService:
    """Settings with defaults merged in; validated by Pydantic."""

    def __init__(self, repo: SettingsRepository) -> None:
        self._repo = repo

    def get(self) -> UserSettings:
        """Current settings. Bad stored data falls back to defaults instead of crashing."""
        stored = {
            key: json.loads(value)
            for key, value in self._repo.get_all().items()
            if key in UserSettings.model_fields
        }
        try:
            return UserSettings.model_validate(stored)
        except ValidationError:
            logger.warning("Stored settings are invalid; using defaults.")
            return UserSettings()

    def update(self, changes: dict[str, Any]) -> UserSettings:
        """Apply a partial update, validate it, save it and return the result."""
        merged = _merge(self.get().model_dump(mode="json"), changes)
        try:
            updated = UserSettings.model_validate(merged)
        except ValidationError as exc:
            raise InvalidSettings(_describe(exc)) from exc
        groups = updated.model_dump(mode="json")
        self._repo.set_many({key: json.dumps(value) for key, value in groups.items()})
        return updated

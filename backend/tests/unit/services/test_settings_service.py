"""SettingsService: defaults, partial updates, validation."""

import pytest

from app.core.errors import InvalidSettings
from app.db.engine import SessionFactory
from app.repositories.settings_repo import SqlSettingsRepository
from app.services.settings_service import SettingsService


def make_service(sessions: SessionFactory) -> SettingsService:
    return SettingsService(SqlSettingsRepository(sessions))


def test_returns_defaults_when_nothing_is_stored(sessions: SessionFactory) -> None:
    settings = make_service(sessions).get()

    assert settings.model.chat_model == "qwen3:4b-instruct"
    assert settings.model.memory_messages == 12
    assert settings.learning.level == "simple"


def test_partial_update_changes_one_field_and_keeps_the_rest(sessions: SessionFactory) -> None:
    service = make_service(sessions)

    service.update({"model": {"chat_model": "phi3:3.8b"}})
    settings = service.get()

    assert settings.model.chat_model == "phi3:3.8b"
    assert settings.model.general_temperature == 0.6
    assert settings.learning.quiz is True


def test_out_of_range_value_is_rejected_and_not_saved(sessions: SessionFactory) -> None:
    service = make_service(sessions)

    with pytest.raises(InvalidSettings, match="memory_messages"):
        service.update({"model": {"memory_messages": 99}})
    assert service.get().model.memory_messages == 12


def test_unknown_setting_is_rejected(sessions: SessionFactory) -> None:
    with pytest.raises(InvalidSettings):
        make_service(sessions).update({"model": {"turbo_mode": True}})

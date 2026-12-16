"""ModelSettings: Claude models are opt-in, and grammar always runs on a local model."""

from app.core.constants import DEFAULT_CHAT_MODEL
from app.schemas.settings import ModelSettings, is_cloud_model


def test_cloud_models_are_off_by_default() -> None:
    assert ModelSettings().cloud_models is False


def test_only_claude_names_are_cloud_models() -> None:
    assert is_cloud_model("claude-opus-5-5")
    assert not is_cloud_model("qwen3:4b-instruct")


def test_grammar_stays_local_while_chat_uses_claude() -> None:
    settings = ModelSettings(chat_model="claude-opus-5-5")

    assert settings.grammar_options(0.1).model == DEFAULT_CHAT_MODEL


def test_a_chosen_grammar_model_is_kept() -> None:
    settings = ModelSettings(chat_model="claude-opus-5-5", grammar_model="gemma3:1b")

    assert settings.grammar_options(0.1).model == "gemma3:1b"

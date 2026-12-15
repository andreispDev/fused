"""PromptBuilder fills the teaching style from settings."""

from app.domain.enums import ChatMode, ExplanationLevel, MessageRole, ScenarioTheme
from app.domain.models import ChatTurn
from app.prompts.builder import PromptBuilder
from app.schemas.settings import LearningSettings

SECTIONS = [
    "Quick Answer",
    "Outline",
    "Step-by-Step Explanation",
    "Real-Life Scenario",
    "Key Takeaways",
]


def test_default_prompt_has_every_teaching_section_and_the_quiz() -> None:
    prompt = PromptBuilder().system(ChatMode.GENERAL, LearningSettings())

    for section in SECTIONS:
        assert section in prompt
    assert "Check Your Understanding" in prompt
    assert "12-year-old" in prompt
    assert "{" not in prompt  # every placeholder was filled


def test_quiz_off_removes_the_quiz_section() -> None:
    prompt = PromptBuilder().system(ChatMode.GENERAL, LearningSettings(quiz=False))

    assert "Check Your Understanding" not in prompt


def test_chosen_theme_and_level_are_used() -> None:
    learning = LearningSettings(theme=ScenarioTheme.BASKETBALL, level=ExplanationLevel.EXPERT)

    prompt = PromptBuilder().system(ChatMode.GENERAL, learning)

    assert "basketball (players" in prompt
    assert "precise and technical" in prompt


def test_custom_theme_uses_the_users_text_and_falls_back_when_empty() -> None:
    builder = PromptBuilder()

    custom = builder.system(
        ChatMode.GENERAL, LearningSettings(theme="custom", custom_theme="volleyball")
    )
    empty = builder.system(ChatMode.GENERAL, LearningSettings(theme="custom", custom_theme="  "))

    assert "analogy from: volleyball" in custom
    assert "whatever everyday situation fits best" in empty


def test_general_messages_start_with_the_system_prompt_then_history() -> None:
    history = [ChatTurn(MessageRole.USER, "What is an API?")]

    messages = PromptBuilder().general(history, LearningSettings())

    assert messages[0].role == MessageRole.SYSTEM
    assert messages[1:] == history

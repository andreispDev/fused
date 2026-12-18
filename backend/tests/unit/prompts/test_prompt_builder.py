"""PromptBuilder fills the teaching style from settings."""

from datetime import date

from app.core.constants import NOT_IN_DOCUMENT
from app.domain.enums import (
    AnswerFormat,
    AnswerLanguage,
    AnswerLength,
    ChatMode,
    ExplanationLevel,
    MessageRole,
    ScenarioTheme,
    SummaryStyle,
)
from app.domain.models import ChatTurn, Chunk, ScoredChunk
from app.prompts.builder import PromptBuilder
from app.prompts.summary import STYLE_TEXT
from app.schemas.settings import DocumentSettings, LearningSettings, UserSettings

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

    messages = PromptBuilder().general(history, LearningSettings(), date(2026, 12, 16))

    assert messages[0].role == MessageRole.SYSTEM
    assert messages[1:] == history


def test_general_prompt_always_has_the_date_and_warns_only_about_changing_facts() -> None:
    history = [ChatTurn(MessageRole.USER, "What is the latest iPhone?")]
    today = date(2026, 12, 16)

    [plain, _] = PromptBuilder().general(history, LearningSettings(), today)
    [changing, _] = PromptBuilder().general(history, LearningSettings(), today, changing_facts=True)

    assert "Wednesday, December 16, 2026" in plain.content
    assert "may have changed" not in plain.content
    assert "may have changed" in changing.content
    assert "{" not in changing.content


def passage(page: int, text: str, score: float = 0.8) -> ScoredChunk:
    return ScoredChunk(Chunk("f1", page, page, text), score)


def test_document_prompt_is_strict_and_labels_the_analogy() -> None:
    prompt = PromptBuilder().system(ChatMode.DOCUMENT, LearningSettings())

    assert NOT_IN_DOCUMENT in prompt
    assert "Never add facts from your own knowledge" in prompt
    assert "Analogy (not from the document)" in prompt
    assert "Real-Life Scenario" not in prompt
    assert "{" not in prompt


def test_document_messages_hold_page_labeled_passages_and_the_question_only() -> None:
    passages = [passage(3, "Chlorophyll absorbs light."), passage(7, "Plants release oxygen.")]

    messages = PromptBuilder().document("What does chlorophyll do?", passages, UserSettings())

    assert [m.role for m in messages] == [MessageRole.SYSTEM, MessageRole.USER]
    user = messages[1].content
    assert "[p. 3]\nChlorophyll absorbs light." in user
    assert "[p. 7]\nPlants release oxygen." in user
    assert "QUESTION: What does chlorophyll do?" in user
    assert "[p. 2], right after every fact" in user  # reminder comes last, next to the question


def test_summary_prompts_are_grounded_and_keep_page_tags() -> None:
    section = [Chunk("f1", 2, 0, "Lumora has one river."), Chunk("f1", 3, 1, "It is long.")]
    builder = PromptBuilder()
    learning = LearningSettings()

    [system, notes] = builder.summary_notes(section, learning)
    [_, summary] = builder.summary(["note A", "note B"], SummaryStyle.SHORT, learning)

    assert "Never add facts from your own knowledge" in system.content
    assert "[p. 2]\nLumora has one river." in notes.content
    assert "[p. 3]\nIt is long." in notes.content
    assert "note A" in summary.content and "note B" in summary.content
    assert STYLE_TEXT[SummaryStyle.SHORT] in summary.content


def test_section_switches_add_and_remove_sections() -> None:
    builder = PromptBuilder()
    plain = builder.system(ChatMode.GENERAL, LearningSettings(outline=False, glossary=True))

    assert "Outline" not in plain
    assert "## Key Terms" in plain
    no_emoji = builder.system(ChatMode.GENERAL, LearningSettings())  # emojis are off by default
    assert "## Quick Answer" in no_emoji
    assert "🧭" not in no_emoji
    assert "Never use emojis" in no_emoji


def test_scenario_can_be_optional_and_document_analogies_can_be_off() -> None:
    builder = PromptBuilder()
    optional = builder.system(ChatMode.GENERAL, LearningSettings(always_scenario=False))
    assert "only if an analogy really helps" in optional

    settings = UserSettings(document=DocumentSettings(analogies=False))
    [system, _] = builder.document("Q?", [passage(1, "A.")], settings)
    assert "Analogy" not in system.content


def test_answer_language_and_explain_simpler_are_in_the_prompt() -> None:
    learning = LearningSettings(answer_language=AnswerLanguage.TAGLISH)
    prompt = PromptBuilder().system(ChatMode.GENERAL, learning, simpler=True)

    assert "Taglish" in prompt
    assert "different analogy" in prompt


def test_explain_simpler_lowers_the_level_one_step() -> None:
    assert ExplanationLevel.EXPERT.simpler() == ExplanationLevel.STANDARD
    assert ExplanationLevel.STANDARD.simpler() == ExplanationLevel.SIMPLE
    assert ExplanationLevel.SIMPLE.simpler() == ExplanationLevel.SIMPLE


def test_plain_format_has_no_lesson_sections_but_keeps_level_and_language() -> None:
    learning = LearningSettings(answer_format=AnswerFormat.PLAIN)
    prompt = PromptBuilder().system(ChatMode.GENERAL, learning)

    for section in [*SECTIONS, "Check Your Understanding"]:
        assert section not in prompt
    assert "normal chat message" in prompt
    assert "12-year-old" in prompt
    assert "same language" in prompt


def test_auto_format_lets_small_talk_skip_the_sections_and_lesson_always_uses_them() -> None:
    auto = PromptBuilder().system(ChatMode.GENERAL, LearningSettings())
    lesson = PromptBuilder().system(
        ChatMode.GENERAL, LearningSettings(answer_format=AnswerFormat.LESSON)
    )

    assert "Small talk" in auto and "Quick Answer" in auto
    assert "Small talk" not in lesson and "Structure every answer" in lesson


def test_plain_document_prompt_stays_strictly_grounded() -> None:
    settings = UserSettings(learning=LearningSettings(answer_format=AnswerFormat.PLAIN))
    [system, _] = PromptBuilder().document("Q?", [], settings)

    assert NOT_IN_DOCUMENT in system.content
    assert "Analogy (not from the document)" not in system.content


def test_scenario_in_tagalog_keeps_the_rest_in_english() -> None:
    learning = LearningSettings(
        answer_language=AnswerLanguage.SCENARIO_FILIPINO, length=AnswerLength.DETAILED
    )
    prompt = PromptBuilder().system(ChatMode.GENERAL, learning)

    assert "Write the answer in English" in prompt
    assert "Scenario (or Analogy) section in Filipino (Tagalog)" in prompt
    assert "elaborated" in prompt


def test_the_tagalog_rule_is_also_inside_the_scenario_section() -> None:
    learning = LearningSettings(answer_language=AnswerLanguage.SCENARIO_FILIPINO)
    prompt = PromptBuilder().system(ChatMode.GENERAL, learning)
    scenario = prompt.split("Real-Life Scenario", 1)[1].split("Key Takeaways", 1)[0]

    assert "Isulat ang buong bahaging ito sa Tagalog" in scenario


def test_language_and_length_reminders_are_added_to_the_question() -> None:
    learning = LearningSettings(
        answer_language=AnswerLanguage.SCENARIO_FILIPINO, length=AnswerLength.SHORT
    )
    history = [ChatTurn(MessageRole.USER, "What is rain?")]
    [_, question] = PromptBuilder().general(history, learning, date(2026, 1, 1))

    assert question.content.startswith("What is rain?")
    assert "Real-Life Scenario section in Tagalog" in question.content
    assert "Keep it short" in question.content

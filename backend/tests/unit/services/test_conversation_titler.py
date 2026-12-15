"""clean_title turns a chatty model reply into a short title."""

import pytest

from app.core.constants import MAX_TITLE_LENGTH, TITLE_MAX_TOKENS
from app.prompts.builder import PromptBuilder
from app.schemas.settings import ModelSettings
from app.services.conversation_titler import ConversationTitler, clean_title
from tests.fakes.fake_llm import FakeLLM


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("Learning About APIs", "Learning About APIs"),
        ('"Learning About APIs."', "Learning About APIs"),
        ("Title: Recursion Basics\nThis title fits because...", "Recursion Basics"),
        ("**Photosynthesis Explained**", "Photosynthesis Explained"),
        ("   \n  ", None),
    ],
)
def test_clean_title(raw: str, expected: str | None) -> None:
    assert clean_title(raw) == expected


def test_long_titles_are_cut() -> None:
    title = clean_title("word " * 50)

    assert title is not None
    assert len(title) <= MAX_TITLE_LENGTH


async def test_title_call_is_short() -> None:
    llm = FakeLLM(completion="Recursion Basics")

    title = await ConversationTitler(llm, PromptBuilder()).title_for(
        "What is recursion?", ModelSettings()
    )

    assert title == "Recursion Basics"
    assert llm.complete_calls[0][1].max_tokens == TITLE_MAX_TOKENS

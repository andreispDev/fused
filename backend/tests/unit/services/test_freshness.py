"""asks_about_changing_facts: which questions get the "may be outdated" rule."""

import pytest

from app.services.freshness import asks_about_changing_facts


@pytest.mark.parametrize(
    "question",
    [
        "What is the latest iPhone?",
        "Who is the current president of the Philippines?",
        "How much is the price of rice?",
        "Who won the NBA finals in 2025?",
        "Is Windows 10 still supported?",
    ],
)
def test_questions_about_changing_facts_are_spotted(question: str) -> None:
    assert asks_about_changing_facts(question)


@pytest.mark.parametrize(
    "question",
    [
        "What is photosynthesis?",
        "Explain compound interest",
        "hi",
        "What is today's date?",
        "How many years ago was 2020?",
    ],
)
def test_timeless_questions_are_not(question: str) -> None:
    assert not asks_about_changing_facts(question)

"""is_statement: only statements (and "remember...") are worth a learning step."""

import pytest

from app.services.statement_check import is_statement


@pytest.mark.parametrize(
    "message",
    [
        "James Yap is my friend.",
        "He plays basketball for the Giants",
        "Remember that the meeting moved to Friday",
        "Forget what I said about Ana",
        "Si Ana ay isang nurse sa Davao.",
    ],
)
def test_statements_are_learned_from(message: str) -> None:
    assert is_statement(message)


@pytest.mark.parametrize(
    "message",
    [
        "What can James Yap do?",
        "who is he",
        "Explain photosynthesis simply",
        "Write a leave letter for tomorrow",
        "Sino si James?",
        "thanks",
        "James plays basketball?",
    ],
)
def test_questions_and_requests_are_not(message: str) -> None:
    assert not is_statement(message)

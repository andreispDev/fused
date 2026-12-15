"""clean_title turns a chatty model reply into a short title."""

import pytest

from app.core.constants import MAX_TITLE_LENGTH
from app.services.conversation_titler import clean_title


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

"""snippet(): the text around the first match, on one line."""

from app.services.search_service import snippet


def test_short_text_is_kept_whole() -> None:
    assert snippet("Water boils\nat 100 C.", "boils") == "Water boils at 100 C."


def test_long_text_is_cut_around_the_match() -> None:
    text = "start " + "x " * 200 + "needle " + "y " * 200

    result = snippet(text, "needle", width=40)

    assert "needle" in result
    assert result.startswith("…")
    assert result.endswith("…")


def test_markdown_marks_are_left_out() -> None:
    assert snippet("## Quick Answer\n**GitHub** stores `code`.", "github") == (
        "Quick Answer GitHub stores code."
    )

"""Placing a model's find-and-replace edits, and the diffs shown for them."""

import pytest

from app.core.errors import NotEditable
from app.domain.workspace import Edit
from app.services.text_edits import apply_edits, diff_lines, editable_text, newline_of, to_bytes

CODE = "def total(a, b):\n    return a - b\n\n\ndef zero():\n    return 0\n"


def test_an_edit_found_once_is_placed() -> None:
    text, placed = apply_edits(CODE, [Edit("    return a - b", "    return a + b")])

    assert placed == 1
    assert "return a + b" in text


def test_missing_or_repeated_text_is_dropped() -> None:
    edits = [Edit("return a * b", "x"), Edit("    return", "    yield")]

    assert apply_edits(CODE, edits) == (CODE, 0)


def test_stray_spaces_around_the_text_are_forgiven() -> None:
    text, placed = apply_edits(CODE, [Edit("  return 0  \n", "return 1")])

    assert placed == 1
    assert text.endswith("    return 1\n")


def test_windows_line_ends_are_kept() -> None:
    data = CODE.replace("\n", "\r\n").encode()
    text = editable_text(data, "math.py")

    assert "\r" not in text
    assert to_bytes(text, newline_of(data)) == data


def test_binary_and_non_utf8_files_are_not_editable() -> None:
    for data in (b"\xff\xfe\x00", b"a\x00b"):
        with pytest.raises(NotEditable):
            editable_text(data, "file.bin")


def test_the_diff_shows_removed_and_added_lines() -> None:
    diff = diff_lines(CODE, CODE.replace("a - b", "a + b"), "math.py")

    assert diff[0].startswith("@@")
    assert "-    return a - b" in diff and "+    return a + b" in diff

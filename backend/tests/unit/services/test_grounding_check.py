"""grounding_check: what a Document-mode answer says that the file doesn't."""

from app.services.grounding_check import check_answer, warning_note

FILE = [
    "Every staff member gets 15 days of paid leave per year. Leave requests must be sent to "
    "the manager, Maria Santos, at least 2 weeks in advance. Sick leave needs a doctor's note "
    "if it lasts more than 2 days. The fridge must stay between 1 °C and 4 °C. Pay: ₱1,050."
]


def test_a_changed_number_is_flagged() -> None:
    found = check_answer("You must ask at least -2 weeks in advance [p. 1].", FILE)

    assert found.numbers == ["-2"]


def test_numbers_from_the_file_page_tags_and_list_marks_pass() -> None:
    answer = "1. You get 15 days [p. 1].\n2. Ask 2 weeks before [p. 1]. Pay is ₱1050 [p. 1]."

    assert check_answer(answer, FILE).numbers == []


def test_a_claim_the_file_does_not_make_is_flagged() -> None:
    claim = (
        "This rule helps make sure that only real illnesses are covered and that the bakery "
        "follows food safety and staff care rules."
    )

    assert check_answer(f"A note is needed after 2 days [p. 1]. {claim}", FILE).sentences == [claim]


def test_the_analogy_may_invent_numbers_and_stories() -> None:
    answer = (
        "## 🧭 Quick Answer\nYou get 15 days [p. 1].\n\n## 🏀 Analogy (not from the document)\n"
        "Luis is 12 years old and saves 300 coins in a piggy bank every single month.\n\n"
        "## ✅ Key Takeaways\n- 15 days of leave [p. 1]."
    )

    found = check_answer(answer, FILE)

    assert not found.found
    assert warning_note(found) == ""


def test_the_note_lists_what_to_double_check() -> None:
    note = warning_note(check_answer("Ask -2 weeks before [p. 1].", FILE))

    assert "Double-check" in note and "**-2**" in note


def test_a_short_analogy_heading_or_label_is_also_skipped() -> None:
    for start in ("## 🏀 Analogy", "Analogy:"):
        answer = f"You get 15 days [p. 1].\n\n{start}\nA team of 11 players trains 3 times a week."

        assert check_answer(answer, FILE).numbers == []

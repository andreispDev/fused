from app.core.constants import GRAMMAR_UNEXPLAINED_REASON
from app.domain.models import GrammarIssue, GrammarSuggestion
from app.services.grammar_offsets import issues_from_correction, locate_issues

TEXT = "she go to school yesterday and she go home"


def fix(original: str, suggestion: str) -> GrammarSuggestion:
    return GrammarSuggestion(original, suggestion, "why")


def test_issues_get_offsets_in_reading_order() -> None:
    issues = locate_issues(TEXT, [fix("she go", "She went"), fix("she go", "she went")])

    assert [(i.start, i.end) for i in issues] == [(0, 6), (31, 37)]
    assert all(TEXT[i.start : i.end] == i.original for i in issues)


def test_case_differences_still_match_and_keep_the_real_text() -> None:
    [issue] = locate_issues("I has a apple", [fix("A APPLE", "an apple")])
    assert issue == GrammarIssue("a apple", "an apple", "why", 6, 13)


def test_close_quotes_are_matched_approximately() -> None:
    [issue] = locate_issues(
        "I goed to the  store.", [fix("goed to the store", "went to the store")]
    )
    assert issue.original.startswith("goed")


def test_unplaceable_overlapping_and_no_op_issues_are_dropped() -> None:
    suggestions = [
        fix("she go to", "she goes to"),
        fix("go to school", "went to school"),  # overlaps the first one
        fix("zebra crossing", "a zebra crossing"),  # not in the text
        fix("home", "home"),  # changes nothing
    ]
    assert [i.original for i in locate_issues(TEXT, suggestions)] == ["she go to"]


def test_every_change_in_the_correction_is_an_issue_with_the_models_reason() -> None:
    text = "can you help me with my homework"
    issues = issues_from_correction(text, "Can you help me with my homework?", [fix("can", "Can")])

    assert [(i.original, i.suggestion, i.reason) for i in issues] == [
        ("can", "Can", "why"),
        ("homework", "homework?", GRAMMAR_UNEXPLAINED_REASON),
    ]
    assert text[issues[1].start : issues[1].end] == "homework"


def test_a_listed_fix_that_disagrees_with_the_correction_cannot_double_apply() -> None:
    text = "The weather is nice today and we go."
    corrected = "The weather is nice today, and we go."
    # The model listed the comma on "and"; the correction put it on "today".
    [issue] = issues_from_correction(text, corrected, [fix("and", ", and")])

    assert (issue.original, issue.suggestion) == ("today", "today,")
    assert text[: issue.start] + issue.suggestion + text[issue.end :] == corrected


def test_inserted_words_attach_to_the_word_before() -> None:
    [issue] = issues_from_correction("I went store", "I went to the store", [])
    assert (issue.original, issue.suggestion) == ("went", "went to the")


def test_no_correction_means_no_issues() -> None:
    assert issues_from_correction("she go", "", [fix("she go", "she went")]) == []

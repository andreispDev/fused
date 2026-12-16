"""The labels of an explanation are bold, whatever the model wrote."""

from app.services.explain_service import bold_labels


def test_plain_and_half_bold_labels_become_bold() -> None:
    text = "It is a tool.\n\nWhy it matters: speed.\n\n**Example**: a shop page."

    assert (
        bold_labels(text)
        == "It is a tool.\n\n**Why it matters:** speed.\n\n**Example:** a shop page."
    )


def test_already_bold_labels_are_left_alone() -> None:
    assert bold_labels("**Example:** a shop.") == "**Example:** a shop."

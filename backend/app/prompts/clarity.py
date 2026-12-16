""" "Make it clearer": what to add when the reader ticks boxes under an answer."""

from app.domain.enums import ChatMode, ClarityExtra

CLARITY_INTRO = """

THE READER ASKED FOR THIS ANSWER AGAIN, EXPLAINED MORE CLEARLY.
Answer the same question again, and this time include:"""

CLARITY_TEXT: dict[ClarityExtra, str] = {
    ClarityExtra.SCENARIO: (
        "A real-life scenario: a short story about {theme} that shows the idea in action."
    ),
    ClarityExtra.TABLE: (
        "A Markdown table that puts the key points side by side "
        "(a header row and at least 2 rows; short words in each cell)."
    ),
    ClarityExtra.STEPS: "Numbered step-by-step instructions, one small step per line.",
    ClarityExtra.EXAMPLES: "2 or 3 short, concrete examples.",
    ClarityExtra.QUIZ: (
        "3 short quiz questions at the end. Put each answer inside "
        "<details><summary>Show answer</summary>...</details>."
    ),
}

# Document mode: everything except the analogy must still come from the passages.
DOCUMENT_CLARITY_RULE = """
Tables, steps and examples use ONLY facts from the passages, with page tags.
A scenario is an analogy: label it "Analogy (not from the document)" and add no new facts."""


def clarity_note(extras: tuple[ClarityExtra, ...], mode: ChatMode, theme: str) -> str:
    """The note that asks for the ticked extras ("" when none are ticked)."""
    if not extras:
        return ""
    lines = [f"- {CLARITY_TEXT[extra].format(theme=theme)}" for extra in extras]
    rule = DOCUMENT_CLARITY_RULE if mode == ChatMode.DOCUMENT else ""
    return CLARITY_INTRO + "\n" + "\n".join(lines) + rule

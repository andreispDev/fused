"""Spots questions whose answer changes over time, so only those get the "may be outdated" rule.

A small model adds a warning to every answer when it has to decide itself (even to
"What is photosynthesis?"), so the app decides with a plain word list instead.
"""

import re

_CHANGING = re.compile(
    r"\b("
    # No "today", "now" or years: "What is today's date?" and "How long ago was 2020?" are
    # answered from the date the prompt gives, so the warning would be wrong there.
    r"latest|newest|current(ly)?|right now|this (week|month)|recent(ly)?|"
    r"news|update[sd]?|price[sd]?|cost|stock|exchange rate|weather|score|won|winner|"
    r"president|prime minister|mayor|governor|senator|ceo|champion|ranking|"
    r"release[sd]?|version|upcoming|still|anymore"
    r")\b"
)


def asks_about_changing_facts(text: str) -> bool:
    """True for questions like "Who is the president?" or "What is the latest iPhone?"."""
    return bool(_CHANGING.search(text.lower()))

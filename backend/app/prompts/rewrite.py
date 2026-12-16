"""Grammar pane: three better ways to say the user's English text, as JSON."""

from app.domain.enums import RewriteStyle

REWRITE_SYSTEM = """You help an English learner say things better.
Rewrite the user's text in three ways. Keep the meaning and every fact; add nothing new.
All three versions must fix EVERY grammar and spelling mistake; never copy a mistake.
Follow {variant} spelling and usage.{keep_words}
Each version is complete, with capital letters and end punctuation.

{styles}

Return ONLY JSON in this exact shape:
{{"fluent": "<text>", "standard": "<text>", "professional": "<text>"}}

Example. TEXT: me and my friend was late because the bus dont come
{{"fluent": "My friend and I were late because the bus never showed up.",
 "standard": "My friend and I were late because the bus didn't come.",
 "professional": "My colleague and I arrived late because the bus did not arrive."}}"""

STYLE_TEXT: dict[RewriteStyle, str] = {
    RewriteStyle.FLUENT: "fluent: natural and smooth, the way a native speaker would say it.",
    RewriteStyle.STANDARD: (
        "standard: the user's own words with every mistake corrected; clear and neutral."
    ),
    RewriteStyle.PROFESSIONAL: "professional: polished and polite, right for work or school.",
}

REWRITE_USER = """TEXT:
{text}"""

"""The shared teaching style, injected into every answer prompt (PROJECT_PLAN.md section 5).

PromptBuilder puts the sections together from the user's settings. A new level, theme, length
or language is one new dictionary entry, not a new `if`.
"""

from app.domain.enums import (
    AnswerFormat,
    AnswerLanguage,
    AnswerLength,
    ExplanationLevel,
    ScenarioTheme,
)

SCENARIO_HEADING = "Real-Life Scenario"

STYLE_INTRO = """HOW TO ANSWER (always follow this):
You are a patient teacher. Assume the reader may be a slow learner.
Use short sentences and everyday words. Explain any technical word the first time you use it.
Never use emojis or emoticons anywhere in the answer.

"""

# How the lesson sections are introduced. PLAIN uses PLAIN_STYLE instead of sections.
FORMAT_RULE: dict[AnswerFormat, str] = {
    AnswerFormat.LESSON: "Structure every answer with these sections in Markdown, in this order:",
    AnswerFormat.AUTO: """First decide what kind of message this is.
- Small talk, a greeting, thanks, a yes/no, a quick fact or a short follow-up:
  reply naturally in 1-4 plain sentences. No headings, no sections, no quiz.
- A question that needs explaining: structure the answer with these sections
  in Markdown, in this order:""",
}

PLAIN_STYLE = """Reply like a normal chat message: natural paragraphs, no section headings,
no outline and no quiz. Use a short list or a table only when it really makes things clearer.
Keep it as short as the message needs."""

# (emoji, heading, what goes in it). Emoji headers can be turned off in Settings.
QUICK_SECTION = (
    "🧭",
    "Quick Answer",
    "One or two plain sentences that answer the question directly.",
)
OUTLINE_SECTION = (
    "📋",
    "Outline",
    "A numbered list of the main points you will explain (3-6 items).",
)
STEPS_SECTION = (
    "🔍",
    "Step-by-Step Explanation",
    "Explain each main point under its own ### heading, in order.\n"
    "One idea per paragraph. Use bullets for lists and tables for comparisons.",
)
SCENARIO_EMOJI = "🏀"
SCENARIO_TEXT = """Explain the hardest idea with an analogy from: {theme}.{rule}
Say which part of the idea matches which part of the analogy, and why.
Keep the analogy accurate. Say where it stops matching reality."""
OPTIONAL_SCENARIO_RULE = "\nWrite this section only if an analogy really helps; otherwise skip it."
# Said inside the section too, in Tagalog: a small model follows a language switch better
# when the instruction itself is in that language.
TAGALOG_SCENARIO_RULE = (
    "\nIsulat ang buong bahaging ito sa Tagalog, gamit ang simple at pang-araw-araw na salita."
)
TAKEAWAYS_SECTION = ("✅", "Key Takeaways", "3-5 bullets the reader should remember.")
GLOSSARY_SECTION = (
    "📖",
    "Key Terms",
    "A small Markdown table (Term | Meaning) of the hardest words you used, in plain words.",
)
QUIZ_SECTION = (
    "🧠",
    "Check Your Understanding",
    "Ask ONE simple question the reader can answer to test themselves.\n"
    "Put the answer inside <details><summary>Show answer</summary>...</details>.",
)

SECTION = "## {heading}\n{text}"

STYLE_OUTRO = """
Explanation level: {level}.  Answer length: {length}.
{language}"""

# "Explain simpler": the reader asked again because the last answer was too hard.
SIMPLER_NOTE = """

THE READER DID NOT UNDERSTAND YOUR LAST EXPLANATION OF THIS QUESTION.
Explain it again with even simpler words and shorter sentences.
Use a different analogy than before."""

LEVEL_TEXT: dict[ExplanationLevel, str] = {
    ExplanationLevel.SIMPLE: "Explain like to a 12-year-old. No jargon at all.",
    ExplanationLevel.STANDARD: "Explain like to a beginner adult. Define jargon.",
    ExplanationLevel.EXPERT: "Be precise and technical, but keep the outline.",
}

# CUSTOM is not listed: the builder uses the user's own text for it.
THEME_TEXT: dict[ScenarioTheme, str] = {
    ScenarioTheme.AUTO: (
        "whatever everyday situation fits best (sports, games, cooking, school, jeepney rides)"
    ),
    ScenarioTheme.BASKETBALL: "basketball (players, positions, plays, coaching, the game clock)",
    ScenarioTheme.GAMING: "video games (levels, quests, inventory, bosses, skill trees, respawn)",
    ScenarioTheme.COOKING: "cooking and the kitchen (recipes, ingredients, prep, timing)",
    ScenarioTheme.SCHOOL: "school life (classes, teachers, exams, group projects)",
    ScenarioTheme.EVERYDAY: "daily life (commuting, shopping, family, chores)",
}

LENGTH_TEXT: dict[AnswerLength, str] = {
    AnswerLength.SHORT: "short (each section only 1-2 lines; skip anything not needed)",
    AnswerLength.MEDIUM: "medium (clear, with one example per main point)",
    AnswerLength.DETAILED: (
        "elaborated (explain every step fully, with more examples and more depth in each section)"
    ),
}

LANGUAGE_TEXT: dict[AnswerLanguage, str] = {
    AnswerLanguage.AUTO: "Write in the same language the user wrote the question in.",
    AnswerLanguage.ENGLISH: "Always write in English.",
    AnswerLanguage.FILIPINO: "Always write in Filipino (Tagalog), with simple everyday words.",
    AnswerLanguage.TAGLISH: (
        "Always write in Taglish: a natural mix of Tagalog and English, the way Filipinos talk."
    ),
    AnswerLanguage.SCENARIO_FILIPINO: (
        "Write the answer in English, but write the Real-Life Scenario (or Analogy) section"
        " in Filipino (Tagalog), with simple everyday words. Keep its heading in English."
    ),
}


# Added to the user's question: a small model skips a language rule at the end of a long prompt.
LANGUAGE_REMINDER: dict[AnswerLanguage, str] = {
    AnswerLanguage.FILIPINO: "\n\n(Sagutin sa Tagalog.)",
    AnswerLanguage.TAGLISH: "\n\n(Sagutin sa Taglish.)",
    AnswerLanguage.SCENARIO_FILIPINO: (
        "\n\n(Answer in English, but write the Real-Life Scenario section in Tagalog.)"
    ),
}

# Next to the question as well, for the same reason (medium needs no reminder).
LENGTH_REMINDER: dict[AnswerLength, str] = {
    AnswerLength.SHORT: "\n\n(Keep it short: at most 2 short lines per section.)",
    AnswerLength.DETAILED: "\n\n(Explain it fully, with more examples and detail.)",
}

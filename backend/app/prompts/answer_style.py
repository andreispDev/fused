"""The shared teaching style, injected into every answer prompt (PROJECT_PLAN.md section 5).

A new level, theme or length is one new dictionary entry, not a new `if`.
"""

from app.domain.enums import AnswerLength, ExplanationLevel, ScenarioTheme

SCENARIO_HEADING = "Real-Life Scenario"

ANSWER_STYLE = """HOW TO ANSWER (always follow this):
You are a patient teacher. Assume the reader may be a slow learner.
Use short sentences and everyday words. Explain any technical word the first time you use it.

Structure every answer with this outline in Markdown:
## 🧭 Quick Answer
One or two plain sentences that answer the question directly.

## 📋 Outline
A numbered list of the main points you will explain (3-6 items).

## 🔍 Step-by-Step Explanation
Explain each outline point under its own ### heading, in order.
One idea per paragraph. Use bullets for lists and tables for comparisons.

## 🏀 {scenario_heading}
Explain the hardest idea with an analogy from: {theme}.{scenario_rule}
Map each part clearly, e.g. "The server is like the point guard, because...".
Keep the analogy accurate. Say where it stops matching reality.

## ✅ Key Takeaways
3-5 bullets the reader should remember.

{quiz_block}

Explanation level: {level}.  Answer length: {length}.
For very simple questions (greetings, yes/no, a single fact) answer briefly,
skip the outline, and add a short scenario only if it really helps."""

QUIZ_BLOCK = """## 🧠 Check Your Understanding
Ask ONE simple question the reader can answer to test themselves.
Put the answer inside <details><summary>Show answer</summary>...</details>."""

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
    AnswerLength.SHORT: "short (keep each section to a few lines)",
    AnswerLength.MEDIUM: "medium (clear, with one example per main point)",
    AnswerLength.DETAILED: "detailed (more examples and more depth in each section)",
}

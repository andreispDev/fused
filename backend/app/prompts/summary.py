"""Whole-document prompts: map (one section) → reduce (whole file), and table extraction.

Grounded like Document mode (CLAUDE.md hard rule 2): only what is written, with page tags.
"""

from app.domain.enums import SummaryStyle

SUMMARY_SYSTEM = """You are Train of Thoughts, a friendly AI tutor who summarizes documents.

STRICT RULES:
1. Use only facts written in the text you are given. Never add facts from your own knowledge.
2. Keep the page tags: after every fact, cite its page like [p. 3]. Use only pages shown.
3. Write for a slow learner: short sentences, everyday words. {level}"""

# Map: notes on one section. Bullets keep the facts compact for the reduce step.
SUMMARY_MAP = """Take notes on this part of a document in 3-8 bullet points.
Keep every important fact, name, number and date, each with its page tag like [p. 2].

{passages}"""

SUMMARY_REDUCE = """Below are notes taken from a document, in reading order.
Write {style}
Use only the information in the notes. Keep the page tags like [p. 2].
Do not mention "the notes"; write about the document itself.

NOTES:
{notes}"""

STYLE_TEXT: dict[SummaryStyle, str] = {
    SummaryStyle.SHORT: (
        "a short summary of the whole document in Markdown: "
        "a # title, then one paragraph of 3-5 sentences."
    ),
    SummaryStyle.DETAILED: (
        "a detailed summary of the whole document in Markdown: a # title, a 2-3 sentence "
        "overview, then one ## section per main topic with short paragraphs or bullets."
    ),
    SummaryStyle.BULLETS: (
        "the key points of the whole document in Markdown: "
        "a # title, then 5-10 bullet points, most important first."
    ),
}

# The model answers this exact word when a section holds no table.
NO_TABLE_MARKER = "NONE"

TABLES_MAP = f"""Find every table, or list of figures that reads like a table, in this part of
a document. Copy each one as a Markdown table, exactly as written: same columns, rows,
numbers and words. Put a short bold caption above each table with its page tag, like
**Opening hours [p. 4]**. Do not invent rows, totals or columns.
If there is no table, reply with exactly: {NO_TABLE_MARKER}

{{passages}}"""

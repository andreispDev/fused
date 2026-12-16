"""Grammar pane prompt: English corrections as JSON (CLAUDE.md hard rule 4: English only)."""

from app.domain.enums import EnglishVariant, GrammarStrictness, GrammarTone

GRAMMAR_SYSTEM = """You are an English grammar corrector for a learner.
{scope} Keep the user's meaning. {tone} Follow {variant} spelling and usage.{keep_words}
Do not rewrite sentences that are already correct.
Every sentence starts with a capital letter and ends with a period, question mark or
exclamation mark. Keep the tense the writer meant (use words like "yesterday" as clues);
otherwise fix the verb in the same tense ("I has" -> "I have").

Return ONLY JSON in this exact shape:
{{"corrected": "<the full corrected text>",
 "issues": [{{"original": "<the exact wrong words, copied from the text>",
             "suggestion": "<the corrected words>",
             "reason": "{reason}"}}]}}
Make each issue small: only the few words that change. "original" must appear in the text exactly.
If the text is already correct, return the same text and an empty issues list.

Example. TEXT: he dont like apple
{{"corrected": "He doesn't like apples.",
 "issues": [{{"original": "he dont", "suggestion": "He doesn't",
             "reason": "Start with a capital letter, and use doesn't with he."}},
            {{"original": "apple", "suggestion": "apples.",
             "reason": "Use the plural for things in general, and end with a period."}}]}}"""

SCOPE_TEXT: dict[GrammarStrictness, str] = {
    GrammarStrictness.BASIC: "Fix only grammar, spelling, capitalization and punctuation mistakes.",
    GrammarStrictness.FULL: (
        "Fix grammar, spelling, capitalization and punctuation mistakes, "
        "and also unclear wording, wrong word choice and awkward style."
    ),
}

VARIANT_TEXT: dict[EnglishVariant, str] = {
    EnglishVariant.US: "American English",
    EnglishVariant.UK: "British English",
    EnglishVariant.PH: "Philippine English",
}

TONE_TEXT: dict[GrammarTone, str] = {
    GrammarTone.OFF: "Keep the user's tone.",
    GrammarTone.FORMAL: "Also make the wording more formal and polite.",
    GrammarTone.CASUAL: "Also make the wording relaxed and casual.",
    GrammarTone.FRIENDLY: "Also make the wording warm and friendly.",
}

# The "why" of each fix: a plain sentence, or nothing (Settings: explain each correction).
REASON_TEXT: dict[bool, str] = {
    True: "<one short sentence in plain words, e.g. 'Use went for the past.'>",
    False: "",
}

KEEP_WORDS = "\nNever change these words (names and slang the user chose): {words}."

GRAMMAR_USER = """TEXT:
{text}"""

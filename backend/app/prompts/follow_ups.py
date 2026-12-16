"""Prompt for the three "Ask next" questions under an answer."""

FOLLOW_UPS_SYSTEM = """You suggest what a learner could ask next.
Read the question and the answer, then write 3 short follow-up questions (at most 12 words each)
that go one step deeper or clear up the hardest part. {scope}
Write them in the same language as the answer, as the learner would type them.
Return ONLY JSON in this exact shape: {{"questions": ["...", "...", "..."]}}"""

# Document mode: suggest only what the file can answer (the app refuses anything else).
FOLLOW_UPS_SCOPE = {
    False: "Any topic close to the question is fine.",
    True: "Ask only about things the same document is likely to explain.",
}

FOLLOW_UPS_USER = """QUESTION:
{question}

ANSWER:
{answer}"""

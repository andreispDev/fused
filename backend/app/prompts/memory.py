"""Keeping a short list of facts about the user, and giving it to new chats."""

MEMORY_UPDATE_PROMPT = """You keep a short list of lasting facts about the user of a tutoring app.

Facts you know now (JSON):
{facts}

The user just wrote:
\"\"\"{message}\"\"\"

Return the full, updated list as JSON: {{"facts": ["...", "..."]}}
- Keep every fact you know now, unless the user just corrected or took it back.
- Add only lasting facts the user stated about THEMSELVES: name, age, school or job, where
  they live, languages, hobbies, likes and dislikes, goals, how they like to learn.
- Do not add guesses, the topic of their question, or facts about other people.
- One short sentence per fact, about "the user", e.g. "The user's name is Andrei."
- At most {max_facts} facts. If nothing changes, return the facts you know now."""

USER_FACTS_NOTE = """

WHAT YOU KNOW ABOUT THE USER (they told you this in earlier chats):
{facts}
Use it when it helps: greet them by name, pick examples they will like, and answer questions
like "who am I?" or "what is my name?" from it. Do not mention this note."""

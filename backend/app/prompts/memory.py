"""Keeping a short list of facts about the user, and giving it to new chats."""

MEMORY_UPDATE_PROMPT = """You keep a short list of lasting facts about the user of a tutoring app.

Facts you know now (JSON):
{facts}

The user just wrote:
\"\"\"{message}\"\"\"

Return the full, updated list as JSON: {{"facts": ["...", "..."]}}
- Keep every fact you know now, unless the user just corrected or took it back.
- "Remember that..." / "Tandaan mo...": add it. "Forget that..." / "Kalimutan mo...": remove
  that fact; "forget everything about me": return an empty list.
- Add only lasting facts the user stated about THEMSELVES: name, age, school or job, where
  they live, languages, hobbies, likes and dislikes, goals, how they like to learn.
- Do not add guesses, the topic of their question, or facts about other people.
- One short sentence per fact, about "the user", e.g. "The user's name is Ben."
- The user may write in any language (for example Filipino or Taglish). Always write the
  facts in English. Filipino help: "ako si X" / "ako ay X" = I am X (X is often the name);
  "pangalan ko" = my name; "taga-" = from; "nag-aaral ako" = I study; "mahilig ako sa" = I like;
  "ayoko ng" = I don't like; "tandaan mo" = remember; "kalimutan mo" = forget.
- At most {max_facts} facts. If nothing changes, return the facts you know now.

Examples (facts known before → message → reply):
[] → "I'm Ben and I teach math" → {{"facts": ["The user's name is Ben.", "The user teaches math."]}}
[] → "Ako si Maria, taga-Davao ako at nag-aaral ng nursing" →
  {{"facts": ["The user's name is Maria.", "The user is from Davao.", "The user studies nursing."]}}
["The user's name is Ben."] → "Remember that my exam is on Friday" →
  {{"facts": ["The user's name is Ben.", "The user has an exam on Friday."]}}
["The user's name is Ben.", "The user lives in Cebu."] → "Forget that I live in Cebu" →
  {{"facts": ["The user's name is Ben."]}}"""

# Kept even if the model leaves it out: a name said outright is the most asked-about fact.
NAME_FACT = "The user's name is {name}."

USER_FACTS_NOTE = """

WHAT YOU KNOW ABOUT THE USER (they told you this in earlier chats):
{facts}
Use it when it helps: greet them by name, pick examples they will like, and answer questions
like "who am I?" or "what is my name?" from it. Do not mention this note."""


PROJECT_MEMORY_PROMPT = """You keep the memory of one project of the user's notes app.
What the project is for: {purpose}

Facts the project knows now (numbered):
{facts}

The user just wrote:
\"\"\"{message}\"\"\"

Return JSON: {{"add": ["..."], "remove": [1, 2]}}
- "add": new lasting facts the message states about people, places, things, plans or rules.
  One short sentence each that names who or what it is about (never "he", "she" or "it"),
  e.g. "James Yap is the user's friend." Write the facts in English.
- "remove": the numbers of known facts the message corrects or takes back. When a fact
  changes, remove the old one and add the new one. "Forget that..." removes it.
- Do not add questions, guesses, greetings, or what the user asks you to do.
- Do not add a fact the project already knows.
- If nothing should change, return {{"add": [], "remove": []}}.

Examples (known facts → message → reply):
(none) → "James Yap is my friend. He plays basketball for the Giants." →
  {{"add": ["James Yap is the user's friend.", "James Yap plays basketball for the Giants."],
   "remove": []}}
1. James Yap plays basketball for the Giants. → "James moved to the Tigers last year" →
  {{"add": ["James Yap plays basketball for the Tigers."], "remove": [1]}}"""

NO_KNOWN_FACTS = "(none)"
NO_PURPOSE = "(not set)"

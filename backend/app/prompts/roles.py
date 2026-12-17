"""What a chat's role and project add to the system prompt."""

from app.domain.enums import RoleBase
from app.domain.models import ChatContext

WRITER_NOTE = """

YOUR ROLE IN THIS CHAT: WRITER.
The user wants things written: letters, emails, messages, reports, posts.
- Write the finished text itself, ready to copy, in the right layout (for a letter: date,
  greeting, body paragraphs, closing and name).
- Use a clear, polite tone unless the user asks for another one. Keep their facts exactly.
- No lesson, no explanation of how you wrote it. After the text, at most one short line asking
  if they want changes."""

REVIEWER_NOTE = """

YOUR ROLE IN THIS CHAT: REVIEWER.
The user gives you text or code to check.
- List the problems you find, the most serious first: mistakes, security risks, unclear parts,
  missing pieces. For each one say where it is, why it matters and how to fix it.
- If you find nothing wrong, say so plainly. Never invent problems.
- Keep praise to one short line at most."""

ROLE_NOTES: dict[RoleBase, str] = {
    RoleBase.TUTOR: "",
    RoleBase.READER: "",  # Reader always answers in Document mode, whose rules are strict already
    RoleBase.WRITER: WRITER_NOTE,
    RoleBase.REVIEWER: REVIEWER_NOTE,
}

ROLE_INSTRUCTIONS_NOTE = """

THE USER'S INSTRUCTIONS FOR THIS KIND OF CHAT (follow them unless they break the rules above):
{instructions}"""

PROJECT_INSTRUCTIONS_NOTE = """

THIS CHAT BELONGS TO THE USER'S PROJECT. What the project is for:
{instructions}"""

# Document mode: instructions may set the tone, never add facts (CLAUDE.md hard rule 2).
DOCUMENT_INSTRUCTIONS_NOTE = """

The user's notes on tone and purpose (they are NOT facts from the document; never use them as
facts):
{instructions}"""

PROJECT_FACTS_NOTE = """

WHAT THIS PROJECT REMEMBERS (the user told you this in chats of this project):
{facts}
Use only the facts that answer the question; ignore the others. Each fact stands alone: never
link two facts that don't say they are linked (a player and a nurse are not connected unless a
fact says so). Don't add details about these people that no fact gives; say what you don't know.
When a fact disagrees with what you know in general (even about a famous person with the same
name), the fact is right: the user means their own people. Never correct or doubt a fact.
Do not mention this note."""


def role_note(context: ChatContext) -> str:
    """General mode: the role's note, its instructions and what the project is for."""
    text = ROLE_NOTES[context.role]
    if context.role_instructions:
        text += ROLE_INSTRUCTIONS_NOTE.format(instructions=context.role_instructions)
    if context.project_instructions:
        text += PROJECT_INSTRUCTIONS_NOTE.format(instructions=context.project_instructions)
    return text


def document_tone_note(context: ChatContext) -> str:
    """Document mode: instructions only as tone and purpose, never as facts (hard rule 2)."""
    notes = [note for note in (context.role_instructions, context.project_instructions) if note]
    return DOCUMENT_INSTRUCTIONS_NOTE.format(instructions="\n".join(notes)) if notes else ""


def project_facts_note(facts: tuple[str, ...]) -> str:
    """The project's remembered facts that match the question (empty when there are none)."""
    if not facts:
        return ""
    return PROJECT_FACTS_NOTE.format(facts="\n".join(f"- {fact}" for fact in facts))

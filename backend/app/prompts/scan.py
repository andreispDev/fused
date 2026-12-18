"""Prompt for explaining one scanner finding in plain words (no new facts)."""

from app.domain.enums import MessageRole
from app.domain.models import ChatTurn

EXPLAIN_SYSTEM = """A code scanner found a problem in the user's files. Explain it to someone \
who is not a programmer, in plain, short sentences. Write exactly three short parts:

What it means: one or two sentences.
Why it matters: one sentence with a real example of what could go wrong.
How to fix it: one or two sentences.

Use only what is given below. Don't invent file names, versions or numbers. At most 90 words."""

EXPLAIN_BLOCK = """Problem: {title}
Found by: {scanner} (rule {rule}), severity {severity}
Where: {where}
Scanner says: {detail}
{hint}{code}"""


def explain_messages(fields: dict[str, str], code: str) -> list[ChatTurn]:
    """The rules, then the finding (and its lines of code, when they hold no secret)."""
    hint = f"Suggested fix: {fields['fix_hint']}\n" if fields.get("fix_hint") else ""
    lines = f"Code around it:\n{code}" if code else ""
    user = EXPLAIN_BLOCK.format(**fields, hint=hint, code=lines)
    return [ChatTurn(MessageRole.SYSTEM, EXPLAIN_SYSTEM), ChatTurn(MessageRole.USER, user)]


FIX_REQUEST = "Fix this problem {where}: {title}. {detail} {fix_hint}"


def fix_request(fields: dict[str, str]) -> str:
    """The change request a "Fix this" sends to the change set flow."""
    title = fields["title"].removesuffix(".")
    detail = "" if fields["detail"].startswith(title) else fields["detail"]
    text = FIX_REQUEST.format(**{**fields, "title": title, "detail": detail})
    return " ".join(text.split())

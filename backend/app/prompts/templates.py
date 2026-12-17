"""Prompt for the Writer filling a Word template's fields from what the user asks for."""

import json
from collections.abc import Sequence

from app.domain.enums import MessageRole
from app.domain.models import ChatTurn

FILL_SYSTEM = """You are the Writer. You fill in the fields of a document template.
Read what the user wants, then give a value for each field you can fill from it.
- Use only what the user wrote, plus plain wording any letter needs (a greeting, a polite reason).
- Never invent facts: names, dates, numbers, addresses or amounts the user did not give.
  Leave those fields out.
- Dates in a plain form such as "18 December 2026". Keep each value short and formal.
Return ONLY JSON in this exact shape: {"values": {"field name": "value"}}"""

FILL_USER = """FIELDS: {fields}

WHAT THE USER WANTS:
{request}"""


def fill_messages(fields: Sequence[str], request: str) -> list[ChatTurn]:
    """Messages that ask for the template's field values as JSON."""
    user = FILL_USER.format(fields=json.dumps(list(fields)), request=request)
    return [ChatTurn(MessageRole.SYSTEM, FILL_SYSTEM), ChatTurn(MessageRole.USER, user)]

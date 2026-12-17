"""Prompt for proposing edits to files of a linked folder (find-and-replace pieces as JSON)."""

from collections.abc import Mapping

from app.domain.enums import MessageRole
from app.domain.models import ChatTurn

CHANGE_SYSTEM = """You change files for the user. You get their request and the files, each \
with its path. Reply with JSON only, in this shape:
{"summary": "one or two plain sentences: what you changed and why",
 "edits": [{"file": "the path as given", "find": "exact text from the file", \
"replace": "new text"}]}

Rules:
- "find" is copied exactly from the file: same spaces, same line breaks. Make it a whole line \
or a few whole lines, long enough to appear only once in the file.
- "replace" is the full new text for that part. To add lines, find a line next to the spot and \
repeat it in "replace" with the new lines.
- Change only what the request needs. Keep the file's style and indentation.
- Use only the files given. Never invent a path.
- If nothing should change, reply {"summary": "why nothing changes", "edits": []}."""

CHANGE_FILE_BLOCK = "File: {path}\n<<<\n{text}\n>>>"
CHANGE_REQUEST_BLOCK = "Request: {request}\n\n{files}"


def change_messages(request: str, files: Mapping[str, str]) -> list[ChatTurn]:
    """The system rules, then the request with every file's text."""
    blocks = "\n\n".join(CHANGE_FILE_BLOCK.format(path=p, text=t) for p, t in files.items())
    user = CHANGE_REQUEST_BLOCK.format(request=request, files=blocks)
    return [ChatTurn(MessageRole.SYSTEM, CHANGE_SYSTEM), ChatTurn(MessageRole.USER, user)]

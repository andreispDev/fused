"""The local model explains one finding in plain words, from the finding and nearby code."""

from pathlib import Path

from app.core.constants import (
    SCAN_CODE_CONTEXT_LINES,
    SCAN_EXPLAIN_MAX_TOKENS,
    SCAN_EXPLAIN_TEMPERATURE,
)
from app.core.errors import AppError
from app.domain.interfaces import LLM
from app.domain.scanning import RawFinding
from app.domain.workspace import FolderAccess
from app.prompts.scan import explain_messages, fix_request
from app.services.local_model import local_options
from app.services.settings_service import SettingsService


def where(raw: RawFinding) -> str:
    """ "in src/app.py at line 12", or "in requirements.txt"."""
    return f"in {raw.path} at line {raw.line}" if raw.line else f"in {raw.path}"


def fields_of(raw: RawFinding) -> dict[str, str]:
    """The finding as the prompts' fields."""
    return {
        "title": raw.title,
        "scanner": raw.scanner,
        "rule": raw.rule,
        "severity": raw.severity.value,
        "where": where(raw),
        "detail": raw.detail,
        "fix_hint": raw.fix_hint,
    }


def change_request_for(raw: RawFinding) -> str:
    """What "Fix this" asks the change flow to do."""
    return fix_request(fields_of(raw))


class FindingExplainer:
    """Never sends the lines of a secret; always uses a local model."""

    def __init__(self, llm: LLM, settings: SettingsService, access: FolderAccess) -> None:
        self._llm = llm
        self._settings = settings
        self._access = access

    async def explain(self, root: Path, raw: RawFinding) -> str:
        """Three short plain-words parts: what it means, why it matters, how to fix it."""
        options = local_options(self._settings, SCAN_EXPLAIN_TEMPERATURE, SCAN_EXPLAIN_MAX_TOKENS)
        messages = explain_messages(fields_of(raw), self._code(root, raw))
        return (await self._llm.complete(messages, options)).strip()

    def _code(self, root: Path, raw: RawFinding) -> str:
        if not raw.shows_code or not raw.line:
            return ""
        try:
            lines = self._access.read_text(root, raw.path).splitlines()
        except AppError:
            return ""  # the file moved or is one the app never opens
        start = max(0, raw.line - 1 - SCAN_CODE_CONTEXT_LINES)
        block = lines[start : raw.line + SCAN_CODE_CONTEXT_LINES]
        return "\n".join(f"{start + n + 1}: {text}" for n, text in enumerate(block))

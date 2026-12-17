"""The Writer fills a template's fields from what the user asks for (one small JSON call)."""

from dataclasses import replace

from pydantic import BaseModel, ValidationError

from app.core.constants import (
    MAX_FIELD_VALUE,
    TEMPLATE_SUGGEST_MAX_TOKENS,
    TEMPLATE_SUGGEST_TEMPERATURE,
)
from app.domain.interfaces import LLM
from app.prompts.templates import fill_messages
from app.schemas.documents import SuggestOut
from app.services.settings_service import SettingsService
from app.services.template_service import TemplateService


class _Reply(BaseModel):
    values: dict[str, str]


def clean_values(raw: str, fields: tuple[str, ...]) -> dict[str, str]:
    """Values only for the template's own fields, trimmed; {} if the reply isn't valid JSON."""
    try:
        values = _Reply.model_validate_json(raw).values
    except ValidationError:
        return {}
    return {
        name: values[name].strip()[:MAX_FIELD_VALUE]
        for name in fields
        if name in values and values[name].strip()
    }


class TemplateSuggester:
    """Suggestions only: the user sees and can change every value before the file is made."""

    def __init__(self, llm: LLM, templates: TemplateService, settings: SettingsService) -> None:
        self._llm = llm
        self._templates = templates
        self._settings = settings

    async def suggest(self, template_id: str, request: str) -> SuggestOut:
        """Values for the fields the request can fill."""
        fields = self._templates.fields_of(template_id)
        if not fields:
            return SuggestOut(values={})
        model = self._settings.get().model
        options = replace(
            model.generation_options(TEMPLATE_SUGGEST_TEMPERATURE),
            json_mode=True,
            max_tokens=TEMPLATE_SUGGEST_MAX_TOKENS,
        )
        raw = await self._llm.complete(fill_messages(fields, request), options)
        return SuggestOut(values=clean_values(raw, fields))

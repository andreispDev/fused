"""Generation options that always use a local model: folder files never leave this computer."""

from dataclasses import replace

from app.core.constants import DEFAULT_CHAT_MODEL
from app.domain.models import GenerationOptions
from app.schemas.settings import is_cloud_model
from app.services.settings_service import SettingsService


def local_options(
    settings: SettingsService, temperature: float, max_tokens: int, num_ctx: int = 0
) -> GenerationOptions:
    """The chat model's options, with the default local model if a Claude model is chosen."""
    options = settings.get().model.generation_options(temperature)
    model = DEFAULT_CHAT_MODEL if is_cloud_model(options.model) else options.model
    return replace(
        options, model=model, num_ctx=max(options.num_ctx, num_ctx), max_tokens=max_tokens
    )

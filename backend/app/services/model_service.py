"""Lists the models the user can pick and preloads the chosen one."""

import logging

from app.core.errors import AppError
from app.domain.interfaces import ModelCatalog, ModelLoader
from app.schemas.models import ModelsResponse
from app.schemas.settings import ModelSettings

logger = logging.getLogger(__name__)


class ModelService:
    """Installed Ollama models for the model picker, and model warm-up."""

    def __init__(self, catalog: ModelCatalog, loader: ModelLoader) -> None:
        self._catalog = catalog
        self._loader = loader

    async def list_models(self) -> ModelsResponse:
        """Every installed model name."""
        return ModelsResponse(models=await self._catalog.list_models())

    async def warm_up(self, settings: ModelSettings) -> None:
        """Load the chat model now so the first answer does not wait for it.

        Best effort: if it fails, the chat itself reports the problem to the user.
        """
        try:
            await self._loader.load(settings.generation_options(settings.general_temperature))
        except AppError as exc:
            logger.info("Could not preload %s: %s", settings.chat_model, exc.message)

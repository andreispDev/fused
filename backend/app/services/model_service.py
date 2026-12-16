"""Lists the models the user can pick and preloads the chosen one."""

import logging

from app.core.errors import AppError
from app.domain.interfaces import ModelCatalog, ModelLoader
from app.schemas.models import ModelsResponse
from app.schemas.settings import ModelSettings, is_cloud_model
from app.services.settings_service import SettingsService

logger = logging.getLogger(__name__)


class ModelService:
    """Models for the model picker (local, plus Claude when allowed), and model warm-up."""

    def __init__(
        self,
        local: ModelCatalog,
        cloud: ModelCatalog,
        loader: ModelLoader,
        settings: SettingsService,
    ) -> None:
        self._local = local
        self._cloud = cloud
        self._loader = loader
        self._settings = settings

    async def list_models(self) -> ModelsResponse:
        """Installed model names, then Claude models if they are turned on and reachable."""
        local = await self._local.list_models()
        if not self._settings.get().model.cloud_models:
            return ModelsResponse(models=local)
        try:
            return ModelsResponse(models=local + await self._cloud.list_models())
        except AppError as exc:
            return ModelsResponse(models=local, cloud_error=exc.message)

    async def warm_up(self, settings: ModelSettings) -> None:
        """Load the chat model now so the first answer does not wait for it.

        Best effort: if it fails, the chat itself reports the problem to the user.
        A Claude model runs at Anthropic and needs no loading.
        """
        if is_cloud_model(settings.chat_model):
            return
        try:
            await self._loader.load(settings.generation_options(settings.general_temperature))
        except AppError as exc:
            logger.info("Could not preload %s: %s", settings.chat_model, exc.message)

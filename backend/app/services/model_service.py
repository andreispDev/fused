"""Lists the models the user can pick."""

from app.domain.interfaces import ModelCatalog
from app.schemas.models import ModelsResponse


class ModelService:
    """Installed Ollama models for the model picker."""

    def __init__(self, catalog: ModelCatalog) -> None:
        self._catalog = catalog

    async def list_models(self) -> ModelsResponse:
        """Every installed model name."""
        return ModelsResponse(models=await self._catalog.list_models())

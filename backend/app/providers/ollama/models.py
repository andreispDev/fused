"""Lists the models installed in Ollama."""

from app.core.constants import OLLAMA_TAGS_PATH
from app.providers.ollama.http_client import OllamaHttpClient


class OllamaModelCatalog:
    """Implements ModelCatalog using GET /api/tags."""

    def __init__(self, http: OllamaHttpClient) -> None:
        self._http = http

    async def list_models(self) -> list[str]:
        """Names of installed models, sorted A-Z."""
        body = await self._http.get_json(OLLAMA_TAGS_PATH)
        return sorted(str(model["name"]) for model in body.get("models", []))

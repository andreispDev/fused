"""What Ollama has installed (GET /api/tags) and loaded in memory (GET /api/ps)."""

from datetime import datetime
from typing import Any

from app.core.constants import OLLAMA_PS_PATH, OLLAMA_TAGS_PATH
from app.domain.stats import InstalledModel, LoadedModel
from app.providers.ollama.http_client import OllamaHttpClient


def _expiry(model: dict[str, Any]) -> datetime | None:
    raw = model.get("expires_at")
    try:
        return datetime.fromisoformat(str(raw)) if raw else None
    except ValueError:
        return None  # an odd date format shouldn't break the dashboard


class OllamaRuntime:
    """Implements ModelRuntime."""

    def __init__(self, http: OllamaHttpClient) -> None:
        self._http = http

    async def installed_models(self) -> list[InstalledModel]:
        """Pulled models, biggest first."""
        body = await self._http.get_json(OLLAMA_TAGS_PATH)
        models = [
            InstalledModel(name=str(m["name"]), size_bytes=int(m.get("size", 0)))
            for m in body.get("models", [])
        ]
        return sorted(models, key=lambda m: m.size_bytes, reverse=True)

    async def loaded_models(self) -> list[LoadedModel]:
        """Models in memory now, with how much of each sits in GPU memory."""
        body = await self._http.get_json(OLLAMA_PS_PATH)
        return [
            LoadedModel(
                name=str(m["name"]),
                size_bytes=int(m.get("size", 0)),
                vram_bytes=int(m.get("size_vram", 0)),
                expires_at=_expiry(m),
            )
            for m in body.get("models", [])
        ]

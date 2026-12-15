"""Response shape for GET /api/models."""

from pydantic import BaseModel


class ModelsResponse(BaseModel):
    """Installed Ollama model names."""

    models: list[str]

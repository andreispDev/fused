"""Response shape for GET /api/models."""

from pydantic import BaseModel


class ModelsResponse(BaseModel):
    """Installed Ollama models, plus Claude models when they are turned on."""

    models: list[str]
    # Why Claude models are missing although they are turned on (e.g. not signed in).
    cloud_error: str | None = None

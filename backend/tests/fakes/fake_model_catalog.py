"""Fake ModelCatalog with a fixed list of models."""


class FakeModelCatalog:
    """Implements ModelCatalog."""

    def __init__(self, models: list[str] | None = None) -> None:
        self.models = models if models is not None else ["llama3.1:8b", "phi3:3.8b"]

    async def list_models(self) -> list[str]:
        """Return the fixed list."""
        return list(self.models)

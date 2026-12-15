"""Fake ModelCatalog with a fixed list of models."""


class FakeModelCatalog:
    """Implements ModelCatalog."""

    def __init__(self, models: list[str] | None = None) -> None:
        self.models = models if models is not None else ["qwen3:4b-instruct", "phi3:3.8b"]

    async def list_models(self) -> list[str]:
        """Return the fixed list."""
        return list(self.models)

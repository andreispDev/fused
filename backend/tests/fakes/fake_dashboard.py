"""Fakes for the dashboard's providers: usage notes, system load and Ollama models."""

from app.domain.stats import GenerationStats, InstalledModel, LoadedModel, SystemStats

GIB = 1024**3


class FakeUsageRecorder:
    """Implements UsageRecorder: keeps the calls in a list."""

    def __init__(self) -> None:
        self.recorded: list[GenerationStats] = []

    def record(self, stats: GenerationStats) -> None:
        """Remember one call."""
        self.recorded.append(stats)


class FakeSystemMonitor:
    """Implements SystemMonitor with fixed numbers."""

    def snapshot(self) -> SystemStats:
        """Always the same computer."""
        return SystemStats(
            cpu_percent=12.5,
            memory_used=4 * GIB,
            memory_total=16 * GIB,
            disk_used=100 * GIB,
            disk_total=500 * GIB,
            app_memory=GIB // 4,
        )


class FakeModelRuntime:
    """Implements ModelRuntime: one installed model, loaded."""

    async def installed_models(self) -> list[InstalledModel]:
        """The default chat model."""
        return [InstalledModel("qwen3:4b-instruct", 2 * GIB)]

    async def loaded_models(self) -> list[LoadedModel]:
        """The default chat model, fully in GPU memory."""
        return [LoadedModel("qwen3:4b-instruct", 3 * GIB, 3 * GIB, None)]

"""Dashboard system status: this computer's load and Ollama's models, right now."""

from dataclasses import asdict

from app.core.errors import AppError
from app.domain.interfaces import HealthProbe, ModelRuntime, SystemMonitor
from app.schemas.dashboard import InstalledModelOut, LoadedModelOut, OllamaStatusOut, SystemOut

OLLAMA_DOWN = OllamaStatusOut(reachable=False, installed=[], loaded=[])


class SystemStatusService:
    """A snapshot of CPU, memory, disk and Ollama; works with Ollama stopped too."""

    def __init__(self, system: SystemMonitor, runtime: ModelRuntime, ollama: HealthProbe) -> None:
        self._system = system
        self._runtime = runtime
        self._ollama = ollama

    async def status(self) -> SystemOut:
        """This computer now, and what Ollama has installed and loaded."""
        return SystemOut(**asdict(self._system.snapshot()), ollama=await self._ollama_status())

    async def _ollama_status(self) -> OllamaStatusOut:
        if not await self._ollama.is_reachable():
            return OLLAMA_DOWN
        try:
            installed = await self._runtime.installed_models()
            loaded = await self._runtime.loaded_models()
        except AppError:
            return OLLAMA_DOWN  # stopped between the check and the calls
        return OllamaStatusOut(
            reachable=True,
            installed=[InstalledModelOut(**asdict(m)) for m in installed],
            loaded=[LoadedModelOut(**asdict(m)) for m in loaded],
        )

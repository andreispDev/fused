"""HealthService reports API and Ollama status."""

from app.services.health_service import HealthService
from tests.fakes.fake_health_probe import FakeHealthProbe


async def test_reports_ollama_up_when_probe_is_reachable() -> None:
    result = await HealthService(FakeHealthProbe(reachable=True)).check()

    assert result.ok is True
    assert result.ollama is True


async def test_reports_api_ok_even_when_ollama_is_down() -> None:
    result = await HealthService(FakeHealthProbe(reachable=False)).check()

    assert result.ok is True
    assert result.ollama is False

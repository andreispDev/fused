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


async def test_says_when_it_runs_inside_the_desktop_app() -> None:
    """The desktop shell sets DESKTOP=1 and shows reminders itself, so the page must not."""
    assert (await HealthService(FakeHealthProbe(), desktop=True).check()).desktop is True
    assert (await HealthService(FakeHealthProbe()).check()).desktop is False

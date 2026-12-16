"""ModelService: lists models (local, plus Claude when allowed) and preloads the chat model."""

from app.core.errors import CloudNotSignedIn, OllamaUnavailable
from app.db.engine import SessionFactory
from app.domain.interfaces import ModelCatalog
from app.repositories.settings_repo import SqlSettingsRepository
from app.schemas.settings import ModelSettings
from app.services.model_service import ModelService
from app.services.settings_service import SettingsService
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_model_catalog import FakeModelCatalog

LOCAL = ["qwen3:4b-instruct"]
CLAUDE = ["claude-opus-5-5"]


class FailingCatalog:
    """A cloud catalog with no credentials."""

    async def list_models(self) -> list[str]:
        raise CloudNotSignedIn()


def service(
    sessions: SessionFactory,
    *,
    cloud_on: bool,
    cloud: ModelCatalog | None = None,
    llm: FakeLLM | None = None,
) -> ModelService:
    settings = SettingsService(SqlSettingsRepository(sessions))
    settings.update({"model": {"cloud_models": cloud_on}})
    catalog = cloud if cloud is not None else FakeModelCatalog(CLAUDE)
    return ModelService(FakeModelCatalog(LOCAL), catalog, llm or FakeLLM(), settings)


async def test_claude_models_are_listed_only_when_turned_on(sessions: SessionFactory) -> None:
    assert (await service(sessions, cloud_on=False).list_models()).models == LOCAL
    assert (await service(sessions, cloud_on=True).list_models()).models == LOCAL + CLAUDE


async def test_missing_sign_in_keeps_local_models_and_says_why(sessions: SessionFactory) -> None:
    response = await service(sessions, cloud_on=True, cloud=FailingCatalog()).list_models()

    assert response.models == LOCAL
    assert response.cloud_error is not None
    assert "ant auth login" in response.cloud_error


async def test_warm_up_loads_the_chosen_model_with_its_keep_alive(
    sessions: SessionFactory,
) -> None:
    llm = FakeLLM()

    await service(sessions, cloud_on=False, llm=llm).warm_up(
        ModelSettings(chat_model="qwen3:4b-instruct", keep_alive="always")
    )

    assert [(o.model, o.keep_alive) for o in llm.loaded] == [("qwen3:4b-instruct", -1)]


async def test_a_claude_model_needs_no_warm_up(sessions: SessionFactory) -> None:
    llm = FakeLLM()

    await service(sessions, cloud_on=True, llm=llm).warm_up(
        ModelSettings(chat_model="claude-opus-5-5")
    )

    assert llm.loaded == []


async def test_warm_up_failure_is_ignored(sessions: SessionFactory) -> None:
    llm = FakeLLM(error=OllamaUnavailable())

    await service(sessions, cloud_on=False, llm=llm).warm_up(ModelSettings())

    assert len(llm.loaded) == 1

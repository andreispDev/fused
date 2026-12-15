"""ModelService: lists models and preloads the chosen chat model."""

from app.core.errors import OllamaUnavailable
from app.schemas.settings import ModelSettings
from app.services.model_service import ModelService
from tests.fakes.fake_llm import FakeLLM
from tests.fakes.fake_model_catalog import FakeModelCatalog


async def test_warm_up_loads_the_chosen_model_with_its_keep_alive() -> None:
    llm = FakeLLM()

    await ModelService(FakeModelCatalog(), llm).warm_up(
        ModelSettings(chat_model="qwen3:4b-instruct", keep_alive="always")
    )

    assert [(o.model, o.keep_alive) for o in llm.loaded] == [("qwen3:4b-instruct", -1)]


async def test_warm_up_failure_is_ignored() -> None:
    llm = FakeLLM(error=OllamaUnavailable())

    await ModelService(FakeModelCatalog(), llm).warm_up(ModelSettings())

    assert len(llm.loaded) == 1

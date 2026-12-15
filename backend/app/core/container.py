"""The single wiring point: the only place that creates concrete classes."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, replace
from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.core.config import EnvConfig, get_config
from app.db.engine import SessionFactory, create_db_engine, make_session_factory, sqlite_url
from app.domain.interfaces import LLM, HealthProbe, ModelCatalog, ModelLoader
from app.prompts.builder import PromptBuilder
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.llm import OllamaLLM
from app.providers.ollama.models import OllamaModelCatalog
from app.repositories.conversation_repo import SqlConversationRepository
from app.repositories.message_repo import SqlMessageRepository
from app.repositories.settings_repo import SqlSettingsRepository
from app.services.chat_history import ChatHistory
from app.services.chat_service import ChatService
from app.services.conversation_service import ConversationService
from app.services.conversation_titler import ConversationTitler
from app.services.general_answerer import GeneralAnswerer
from app.services.health_service import HealthService
from app.services.model_service import ModelService
from app.services.settings_service import SettingsService

Closer = Callable[[], Awaitable[None]]


@dataclass(frozen=True)
class Container:
    """All services the routes can use, already wired together."""

    health: HealthService
    conversations: ConversationService
    chat: ChatService
    settings: SettingsService
    models: ModelService
    closers: tuple[Closer, ...] = ()

    async def aclose(self) -> None:
        """Release resources (HTTP connections) on shutdown."""
        for close in self.closers:
            await close()


@dataclass(frozen=True)
class Providers:
    """The external tools services need. Tests pass fakes here."""

    llm: LLM
    loader: ModelLoader
    models: ModelCatalog
    ollama_probe: HealthProbe


def wire_services(sessions: SessionFactory, providers: Providers) -> Container:
    """Inject repositories and providers into services."""
    conversations, messages = SqlConversationRepository(sessions), SqlMessageRepository(sessions)
    settings = SettingsService(SqlSettingsRepository(sessions))
    prompts = PromptBuilder()
    chat = ChatService(
        ChatHistory(conversations, messages),
        settings,
        GeneralAnswerer(providers.llm, prompts),
        ConversationTitler(providers.llm, prompts),
    )
    return Container(
        health=HealthService(providers.ollama_probe),
        conversations=ConversationService(conversations, messages),
        chat=chat,
        settings=settings,
        models=ModelService(providers.models, providers.loader),
    )


def build_container(cfg: EnvConfig) -> Container:
    """Real providers (Ollama, SQLite file)."""
    http = OllamaHttpClient(cfg.ollama_base_url)
    llm = OllamaLLM(http)
    providers = Providers(llm=llm, loader=llm, models=OllamaModelCatalog(http), ollama_probe=http)
    sessions = make_session_factory(create_db_engine(sqlite_url(cfg.data_dir)))
    return replace(wire_services(sessions, providers), closers=(http.aclose,))


@lru_cache
def get_container() -> Container:
    """The app-wide container. Tests override this with fakes."""
    return build_container(get_config())


ContainerDep = Annotated[Container, Depends(get_container)]


def get_health_service(container: ContainerDep) -> HealthService:
    """FastAPI dependency for HealthService."""
    return container.health


def get_conversation_service(container: ContainerDep) -> ConversationService:
    """FastAPI dependency for ConversationService."""
    return container.conversations


def get_chat_service(container: ContainerDep) -> ChatService:
    """FastAPI dependency for ChatService."""
    return container.chat


def get_settings_service(container: ContainerDep) -> SettingsService:
    """FastAPI dependency for SettingsService."""
    return container.settings


def get_model_service(container: ContainerDep) -> ModelService:
    """FastAPI dependency for ModelService."""
    return container.models

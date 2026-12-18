"""The single wiring point: the only place that creates concrete classes."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, replace
from datetime import date
from functools import lru_cache
from typing import Annotated, Protocol

from fastapi import Depends

from app.core.config import EnvConfig, get_config
from app.core.constants import (
    BACKUPS_DIRNAME,
    CHROMA_DIRNAME,
    GRAMMAR_CACHE_SIZE,
    GRAMMAR_LANGUAGES,
    TEMPLATES_DIRNAME,
    TOOLS_DIRNAME,
    UPLOADS_DIRNAME,
)
from app.db.engine import SessionFactory, create_db_engine, make_session_factory, sqlite_url
from app.domain.interfaces import (
    LLM,
    Crypto,
    Embedder,
    FactIndex,
    GrammarChecker,
    HealthProbe,
    LanguageDetector,
    ModelCatalog,
    ModelLoader,
    ModelRuntime,
    SystemMonitor,
    VectorStore,
)
from app.parsers.docx_parser import DocxParser
from app.parsers.page_imager import PageImager
from app.parsers.pdf_parser import PdfParser
from app.parsers.pptx_parser import PptxParser
from app.parsers.registry import ParserRegistry
from app.parsers.table_parser import TableParser
from app.parsers.text_parser import TextParser
from app.prompts.builder import PromptBuilder
from app.providers.anthropic.llm import AnthropicLLM
from app.providers.crypto.aes_crypto import AesGcmCrypto
from app.providers.documents.docx_templates import DocxTemplateEngine
from app.providers.documents.office_writer import OfficeWriter
from app.providers.language.lingua_detector import LinguaLanguageDetector
from app.providers.ollama.embedder import OllamaEmbedder
from app.providers.ollama.grammar_checker import OllamaGrammarChecker
from app.providers.ollama.http_client import OllamaHttpClient
from app.providers.ollama.llm import OllamaLLM
from app.providers.ollama.models import OllamaModelCatalog
from app.providers.ollama.runtime import OllamaRuntime
from app.providers.routing_llm import RoutingLLM
from app.providers.scanners.bandit_scanner import BanditScanner
from app.providers.scanners.gitleaks_scanner import GitleaksScanner
from app.providers.scanners.osv_scanner import OsvScanner
from app.providers.scanners.semgrep_scanner import SemgrepScanner
from app.providers.scanners.tool_installer import (
    GITLEAKS_EXE,
    OSV_SCANNER_EXE,
    GitHubToolInstaller,
)
from app.providers.system.psutil_monitor import PsutilSystemMonitor
from app.providers.vectorstore.chroma_fact_index import ChromaFactIndex
from app.providers.vectorstore.chroma_store import ChromaVectorStore
from app.providers.workspace.local_folder import LocalFolder
from app.repositories.change_set_repo import SqlChangeSetRepository
from app.repositories.conversation_repo import SqlConversationRepository
from app.repositories.fact_repo import SqlFactRepository
from app.repositories.file_repo import SqlFileRepository
from app.repositories.folder_repo import SqlFolderRepository
from app.repositories.letter_repo import SqlLetterRepository
from app.repositories.linked_folder_repo import SqlLinkedFolderRepository
from app.repositories.lock_repo import SqlLockStore
from app.repositories.message_repo import SqlMessageRepository
from app.repositories.note_repo import SqlNoteRepository
from app.repositories.role_repo import SqlRoleRepository
from app.repositories.scan_repo import SqlScanRepository
from app.repositories.secret_repo import SqlSecretRepository
from app.repositories.settings_repo import SqlSettingsRepository
from app.repositories.stats_repo import SqlAppStatsReader
from app.repositories.task_repo import SqlTaskRepository
from app.repositories.template_repo import SqlTemplateRepository
from app.repositories.usage_repo import SqlUsageRepository
from app.services.answer_router import AnswerRouter
from app.services.change_service import BackupStore, ChangeService
from app.services.chat_context import ChatContextBuilder
from app.services.chat_data import ChatData
from app.services.chat_history import ChatHistory
from app.services.chat_service import ChatService
from app.services.cloud_key_service import CloudKeyService
from app.services.conversation_service import ConversationService
from app.services.conversation_titler import ConversationTitler
from app.services.document_answerer import DocumentAnswerer
from app.services.explain_service import ExplainService
from app.services.export_service import ExportService
from app.services.file_maintenance import FileMaintenance
from app.services.file_reader import UploadedFileReader
from app.services.file_service import FileService, UploadStorage
from app.services.finding_explainer import FindingExplainer
from app.services.finding_fixer import FindingFixer
from app.services.folder_service import FolderService
from app.services.follow_up_service import FollowUpService
from app.services.general_answerer import GeneralAnswerer
from app.services.grammar_explainer import GrammarExplainer
from app.services.grammar_service import GrammarService
from app.services.health_service import HealthService
from app.services.ingestion_service import IngestionService
from app.services.job_queue import JobQueue
from app.services.letter_service import LetterService
from app.services.lock_service import LockService
from app.services.lru_cache import LruCache
from app.services.memory_learner import MemoryLearner
from app.services.model_service import ModelService
from app.services.note_service import NoteService
from app.services.picture_reader import PictureReader
from app.services.project_memory import ProjectMemory
from app.services.reminder_service import ReminderService
from app.services.rewrite_service import RewriteService
from app.services.role_service import RoleService
from app.services.scan_service import ScanService
from app.services.scanner_setup import ScannerSetup
from app.services.search_service import SearchService
from app.services.settings_service import SettingsService
from app.services.summary_service import SummaryService
from app.services.system_status_service import SystemStatusService
from app.services.task_service import TaskService
from app.services.template_service import TemplateService, TemplateStorage
from app.services.template_suggester import TemplateSuggester
from app.services.usage_stats_service import UsageStatsService
from app.services.user_memory import UserMemory
from app.services.vault import Vault
from app.services.workspace_service import WorkspaceService

Closer = Callable[[], Awaitable[None]]


class CloudLLM(LLM, ModelCatalog, Protocol):
    """A cloud provider answers chats and lists its own models."""


@dataclass(frozen=True)
class Container:
    """All services the routes can use, already wired together."""

    health: HealthService
    conversations: ConversationService
    folders: FolderService
    roles: RoleService
    notes: NoteService
    tasks: TaskService
    reminders: ReminderService
    letters: LetterService
    templates: TemplateService
    template_suggester: TemplateSuggester
    workspace: WorkspaceService
    changes: ChangeService
    scans: ScanService
    scanner_setup: ScannerSetup
    finding_fixer: FindingFixer
    export: ExportService
    project_memory: ProjectMemory
    chat: ChatService
    settings: SettingsService
    models: ModelService
    cloud_key: CloudKeyService
    search: SearchService
    memory: UserMemory
    files: FileService
    ingestion: IngestionService
    grammar: GrammarService
    grammar_explainer: GrammarExplainer
    rewrites: RewriteService
    follow_ups: FollowUpService
    explain: ExplainService
    maintenance: FileMaintenance
    usage: UsageStatsService
    system: SystemStatusService
    lock: LockService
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
    embedder: Embedder
    store: VectorStore
    facts: FactIndex  # vectors of project memory facts
    detector: LanguageDetector
    grammar: GrammarChecker
    runtime: ModelRuntime
    system: SystemMonitor
    crypto: Crypto
    # Claude (Anthropic), built from the key saved in Settings; used only when turned on.
    make_cloud: Callable[[Callable[[], str | None]], "CloudLLM"]


def _parser_registry() -> ParserRegistry:
    """Every file type the app reads. A new type = a new parser here (Open/Closed)."""
    return ParserRegistry([PdfParser(), DocxParser(), PptxParser(), TextParser(), TableParser()])


def wire_services(sessions: SessionFactory, providers: Providers, cfg: EnvConfig) -> Container:
    """Inject repositories and providers into services."""
    vault = Vault(providers.crypto)  # encrypts chat text while the PIN lock is on
    conversations = SqlConversationRepository(sessions, vault)
    messages = SqlMessageRepository(sessions, vault)
    settings = SettingsService(SqlSettingsRepository(sessions))
    uploads_dir, file_repo = cfg.data_dir / UPLOADS_DIRNAME, SqlFileRepository(sessions)
    storage = UploadStorage(uploads_dir, cfg.max_upload_mb)
    folder_repo = SqlFolderRepository(sessions, vault)
    files = FileService(file_repo, conversations, folder_repo, providers.store, settings, storage)
    prompts = PromptBuilder()
    secrets = SqlSecretRepository(sessions, vault)
    cloud_key = CloudKeyService(secrets)
    memory = UserMemory(secrets)
    cloud = providers.make_cloud(cloud_key.current)
    llm = RoutingLLM(providers.llm, cloud, lambda: settings.get().model.cloud_models)
    pictures = PictureReader(llm, prompts, settings)
    reader = UploadedFileReader(_parser_registry(), uploads_dir, PageImager(), pictures)
    queue = JobQueue()  # reading files and scans take turns
    ingestion = IngestionService(
        file_repo, reader, providers.embedder, providers.store, settings, queue
    )
    role_repo = SqlRoleRepository(sessions, vault)
    fact_repo = SqlFactRepository(sessions, vault)
    project_memory = ProjectMemory(fact_repo, providers.facts, providers.embedder)
    roles = RoleService(role_repo, conversations)
    note_repo, task_repo = SqlNoteRepository(sessions, vault), SqlTaskRepository(sessions, vault)
    notes, tasks = NoteService(note_repo, folder_repo), TaskService(task_repo, folder_repo)
    access = LocalFolder(cfg.data_dir)
    links = SqlLinkedFolderRepository(sessions)
    workspace = WorkspaceService(links, access, file_repo, providers.store, folder_repo)
    change_repo = SqlChangeSetRepository(sessions, vault)
    backups = BackupStore(cfg.data_dir / BACKUPS_DIRNAME)
    changes = ChangeService(change_repo, workspace, access, llm, settings, backups)
    scan_repo = SqlScanRepository(sessions, vault)
    tools = cfg.data_dir / TOOLS_DIRNAME
    installer = GitHubToolInstaller(tools)
    semgrep = SemgrepScanner(tools / "semgrep-rules.json")
    osv = OsvScanner(installer.path_of(OSV_SCANNER_EXE), tools / "osv-db")
    scanners = (BanditScanner(), semgrep, GitleaksScanner(installer.path_of(GITLEAKS_EXE)), osv)
    explainer = FindingExplainer(llm, settings, access)
    scans = ScanService(scanners, scan_repo, workspace, access, explainer, queue)
    folders = FolderService(
        folder_repo,
        conversations,
        roles,
        (project_memory, files, notes, tasks, workspace, changes, scans),
    )
    history = ChatHistory(conversations, messages)
    chat = ChatService(
        history,
        settings,
        AnswerRouter(
            files,
            GeneralAnswerer(llm, prompts, date.today, memory),
            DocumentAnswerer(providers.embedder, providers.store, llm, prompts),
            SummaryService(providers.store, llm, prompts),
        ),
        ConversationTitler(llm, prompts),
        MemoryLearner(llm, prompts, memory, project_memory),
        ChatContextBuilder(roles, folders, project_memory),
    )
    conversation_service = ConversationService(conversations, messages, files, folders, roles)
    letter_repo = SqlLetterRepository(sessions, vault)
    template_repo = SqlTemplateRepository(sessions, vault)
    letters = LetterService(letter_repo)
    template_storage = TemplateStorage(cfg.data_dir / TEMPLATES_DIRNAME, cfg.max_upload_mb)
    templates = TemplateService(template_repo, DocxTemplateEngine(), template_storage)
    sealed = (conversations, messages, secrets, role_repo, folder_repo, fact_repo, note_repo)
    chat_data = ChatData(
        (*sealed, task_repo, letter_repo, template_repo, change_repo, scan_repo),
        conversation_service,
        folders,
        (letters, templates),
    )
    return Container(
        health=HealthService(providers.ollama_probe, cfg.desktop),
        conversations=conversation_service,
        folders=folders,
        roles=roles,
        notes=notes,
        tasks=tasks,
        reminders=ReminderService(task_repo),
        letters=letters,
        templates=templates,
        template_suggester=TemplateSuggester(llm, templates, settings),
        workspace=workspace,
        changes=changes,
        scans=scans,
        scanner_setup=ScannerSetup(scanners, (semgrep, osv), installer, workspace, queue),
        finding_fixer=FindingFixer(scan_repo, changes),
        export=ExportService(OfficeWriter()),
        project_memory=project_memory,
        chat=chat,
        settings=settings,
        models=ModelService(providers.models, cloud, providers.loader, settings),
        cloud_key=cloud_key,
        search=SearchService(messages, conversations),
        memory=memory,
        files=files,
        ingestion=ingestion,
        grammar=GrammarService(
            providers.detector, providers.grammar, settings, prompts, LruCache(GRAMMAR_CACHE_SIZE)
        ),
        grammar_explainer=GrammarExplainer(llm, settings, prompts, LruCache(GRAMMAR_CACHE_SIZE)),
        rewrites=RewriteService(
            providers.detector, llm, settings, prompts, LruCache(GRAMMAR_CACHE_SIZE)
        ),
        follow_ups=FollowUpService(llm, history, file_repo, settings, prompts),
        explain=ExplainService(llm, settings, prompts),
        maintenance=FileMaintenance(file_repo, files, providers.store, settings),
        usage=UsageStatsService(
            SqlAppStatsReader(sessions), SqlUsageRepository(sessions), date.today
        ),
        system=SystemStatusService(providers.system, providers.runtime, providers.ollama_probe),
        lock=LockService(SqlLockStore(sessions), providers.crypto, vault, chat_data),
    )


def build_container(cfg: EnvConfig) -> Container:
    """Real providers (Ollama, SQLite file)."""
    sessions = make_session_factory(create_db_engine(sqlite_url(cfg.data_dir)))
    http, usage = OllamaHttpClient(cfg.ollama_base_url), SqlUsageRepository(sessions)
    llm = OllamaLLM(http, usage)
    providers = Providers(
        llm=llm,
        loader=llm,
        models=OllamaModelCatalog(http),
        ollama_probe=http,
        embedder=OllamaEmbedder(http),
        store=ChromaVectorStore(cfg.data_dir / CHROMA_DIRNAME),
        facts=ChromaFactIndex(cfg.data_dir / CHROMA_DIRNAME),
        detector=LinguaLanguageDetector(GRAMMAR_LANGUAGES),
        grammar=OllamaGrammarChecker(http, usage),
        runtime=OllamaRuntime(http),
        system=PsutilSystemMonitor(cfg.data_dir),
        crypto=AesGcmCrypto(),
        make_cloud=AnthropicLLM,
    )
    return replace(wire_services(sessions, providers, cfg), closers=(http.aclose,))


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


def get_note_service(container: ContainerDep) -> NoteService:
    """FastAPI dependency for NoteService."""
    return container.notes


def get_task_service(container: ContainerDep) -> TaskService:
    """FastAPI dependency for TaskService."""
    return container.tasks


def get_letter_service(container: ContainerDep) -> LetterService:
    """FastAPI dependency for LetterService."""
    return container.letters


def get_template_service(container: ContainerDep) -> TemplateService:
    """FastAPI dependency for TemplateService."""
    return container.templates


def get_template_suggester(container: ContainerDep) -> TemplateSuggester:
    """FastAPI dependency for TemplateSuggester."""
    return container.template_suggester


def get_export_service(container: ContainerDep) -> ExportService:
    """FastAPI dependency for ExportService."""
    return container.export


def get_reminder_service(container: ContainerDep) -> ReminderService:
    """FastAPI dependency for ReminderService."""
    return container.reminders


def get_role_service(container: ContainerDep) -> RoleService:
    """FastAPI dependency for RoleService."""
    return container.roles


def get_folder_service(container: ContainerDep) -> FolderService:
    """FastAPI dependency for FolderService."""
    return container.folders


def get_chat_service(container: ContainerDep) -> ChatService:
    """FastAPI dependency for ChatService."""
    return container.chat


def get_settings_service(container: ContainerDep) -> SettingsService:
    """FastAPI dependency for SettingsService."""
    return container.settings


def get_model_service(container: ContainerDep) -> ModelService:
    """FastAPI dependency for ModelService."""
    return container.models


def get_cloud_key_service(container: ContainerDep) -> CloudKeyService:
    """FastAPI dependency for CloudKeyService."""
    return container.cloud_key


def get_project_memory(container: ContainerDep) -> ProjectMemory:
    """FastAPI dependency for ProjectMemory."""
    return container.project_memory


def get_user_memory(container: ContainerDep) -> UserMemory:
    """FastAPI dependency for UserMemory."""
    return container.memory


def get_explain_service(container: ContainerDep) -> ExplainService:
    """FastAPI dependency for ExplainService."""
    return container.explain


def get_search_service(container: ContainerDep) -> SearchService:
    """FastAPI dependency for SearchService."""
    return container.search


def get_file_service(container: ContainerDep) -> FileService:
    """FastAPI dependency for FileService."""
    return container.files


def get_workspace_service(container: ContainerDep) -> WorkspaceService:
    """FastAPI dependency for WorkspaceService."""
    return container.workspace


def get_change_service(container: ContainerDep) -> ChangeService:
    """FastAPI dependency for ChangeService."""
    return container.changes


def get_scan_service(container: ContainerDep) -> ScanService:
    """FastAPI dependency for ScanService."""
    return container.scans


def get_scanner_setup(container: ContainerDep) -> ScannerSetup:
    """FastAPI dependency for ScannerSetup."""
    return container.scanner_setup


def get_finding_fixer(container: ContainerDep) -> FindingFixer:
    """FastAPI dependency for FindingFixer."""
    return container.finding_fixer


def get_ingestion_service(container: ContainerDep) -> IngestionService:
    """FastAPI dependency for IngestionService."""
    return container.ingestion


def get_grammar_service(container: ContainerDep) -> GrammarService:
    """FastAPI dependency for GrammarService."""
    return container.grammar


def get_grammar_explainer(container: ContainerDep) -> GrammarExplainer:
    """FastAPI dependency for GrammarExplainer."""
    return container.grammar_explainer


def get_rewrite_service(container: ContainerDep) -> RewriteService:
    """FastAPI dependency for RewriteService."""
    return container.rewrites


def get_follow_up_service(container: ContainerDep) -> FollowUpService:
    """FastAPI dependency for FollowUpService."""
    return container.follow_ups


def get_usage_stats_service(container: ContainerDep) -> UsageStatsService:
    """FastAPI dependency for UsageStatsService."""
    return container.usage


def get_system_status_service(container: ContainerDep) -> SystemStatusService:
    """FastAPI dependency for SystemStatusService."""
    return container.system


def get_lock_service(container: ContainerDep) -> LockService:
    """FastAPI dependency for LockService."""
    return container.lock


def get_file_maintenance(container: ContainerDep) -> FileMaintenance:
    """FastAPI dependency for FileMaintenance."""
    return container.maintenance

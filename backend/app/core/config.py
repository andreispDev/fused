"""Environment-level configuration (machine setup, not user preferences)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class EnvConfig(BaseSettings):
    """Values read from `.env` or environment variables. User options live in Settings."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # 127.0.0.1, not "localhost": on Windows "localhost" tries IPv6 first and every request
    # to Ollama (IPv4 only) waits ~2 s for that to fail. That was most of the first-word delay.
    ollama_base_url: str = "http://127.0.0.1:11434"
    data_dir: Path = Path("./data")
    max_upload_mb: int = 25
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173"
    # Host names the server answers to. Anything else (a web page that points its own domain
    # at 127.0.0.1, "DNS rebinding") is refused, so other sites can't read your chats.
    allowed_hosts: str = "localhost,127.0.0.1"
    # Set by the desktop shell (DESKTOP=1): it shows reminders as Windows notifications.
    desktop: bool = False

    @property
    def cors_origin_list(self) -> list[str]:
        """CORS origins as a list; the env var is comma-separated."""
        return _split(self.cors_origins)

    @property
    def allowed_host_list(self) -> list[str]:
        """Allowed host names as a list; the env var is comma-separated."""
        return _split(self.allowed_hosts)


def _split(value: str) -> list[str]:
    return [part.strip() for part in value.split(",") if part.strip()]


@lru_cache
def get_config() -> EnvConfig:
    """Load the config once and reuse it."""
    return EnvConfig()

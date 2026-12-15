"""Environment-level configuration (machine setup, not user preferences)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class EnvConfig(BaseSettings):
    """Values read from `.env` or environment variables. User options live in Settings."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    ollama_base_url: str = "http://localhost:11434"
    data_dir: Path = Path("./data")
    max_upload_mb: int = 25
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        """CORS origins as a list; the env var is comma-separated."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_config() -> EnvConfig:
    """Load the config once and reuse it."""
    return EnvConfig()

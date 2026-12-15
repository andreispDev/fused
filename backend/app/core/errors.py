"""Error types the app raises on purpose. One handler in main.py turns them into HTTP."""

from app.core.constants import OLLAMA_UNAVAILABLE_MESSAGE


class AppError(Exception):
    """Base for errors that reach the user with a clear message."""

    status_code: int = 500
    code: str = "app_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class OllamaUnavailable(AppError):
    """Ollama could not be reached (not running, wrong URL, or timed out)."""

    status_code = 503
    code = "ollama_unavailable"

    def __init__(self, message: str = OLLAMA_UNAVAILABLE_MESSAGE) -> None:
        super().__init__(message)

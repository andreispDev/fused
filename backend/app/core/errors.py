"""Error types the app raises on purpose. One handler in main.py turns them into HTTP."""

from app.core.constants import OLLAMA_TIMEOUT_MESSAGE, OLLAMA_UNAVAILABLE_MESSAGE


class AppError(Exception):
    """Base for errors that reach the user with a clear message."""

    status_code: int = 500
    code: str = "app_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class OllamaUnavailable(AppError):
    """Ollama could not be reached (not running or wrong URL)."""

    status_code = 503
    code = "ollama_unavailable"

    def __init__(self, message: str = OLLAMA_UNAVAILABLE_MESSAGE) -> None:
        super().__init__(message)


class ModelNotPulled(AppError):
    """The chosen model is not installed in Ollama."""

    status_code = 400
    code = "model_not_pulled"

    def __init__(self, model: str) -> None:
        super().__init__(
            f"The model '{model}' is not installed. Run `ollama pull {model}` "
            "or pick another model in Settings."
        )


class OllamaError(AppError):
    """Ollama answered, but with an error."""

    status_code = 502
    code = "ollama_error"


class OllamaTimeout(AppError):
    """Ollama is running but sent nothing for too long (slow model, or busy with another answer)."""

    status_code = 504
    code = "ollama_timeout"

    def __init__(self, message: str = OLLAMA_TIMEOUT_MESSAGE) -> None:
        super().__init__(message)


class ConversationNotFound(AppError):
    """No conversation has this id."""

    status_code = 404
    code = "conversation_not_found"

    def __init__(self, conversation_id: str) -> None:
        super().__init__(f"Conversation '{conversation_id}' was not found.")


class InvalidSettings(AppError):
    """A settings update did not pass validation."""

    status_code = 422
    code = "invalid_settings"

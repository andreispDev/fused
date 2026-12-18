"""Error types the app raises on purpose. One handler in main.py turns them into HTTP."""

from app.core.constants import (
    CLOUD_DISABLED_MESSAGE,
    CLOUD_SIGN_IN_MESSAGE,
    CLOUD_UNREACHABLE_MESSAGE,
    OLLAMA_TIMEOUT_MESSAGE,
    OLLAMA_UNAVAILABLE_MESSAGE,
)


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


class CloudDisabled(AppError):
    """A Claude model was asked for, but cloud models are turned off in Settings."""

    status_code = 400
    code = "cloud_disabled"

    def __init__(self, message: str = CLOUD_DISABLED_MESSAGE) -> None:
        super().__init__(message)


class CloudNotSignedIn(AppError):
    """No Anthropic credentials, or they were refused."""

    status_code = 401
    code = "cloud_not_signed_in"

    def __init__(self, message: str = CLOUD_SIGN_IN_MESSAGE) -> None:
        super().__init__(message)


class CloudUnavailable(AppError):
    """Anthropic could not be reached (no internet)."""

    status_code = 503
    code = "cloud_unavailable"

    def __init__(self, message: str = CLOUD_UNREACHABLE_MESSAGE) -> None:
        super().__init__(message)


class CloudError(AppError):
    """Anthropic answered with an error."""

    status_code = 502
    code = "cloud_error"


class ConversationNotFound(AppError):
    """No conversation has this id."""

    status_code = 404
    code = "conversation_not_found"

    def __init__(self, conversation_id: str) -> None:
        super().__init__(f"Conversation '{conversation_id}' was not found.")


class NoteNotFound(AppError):
    """No note has this id."""

    status_code = 404
    code = "note_not_found"

    def __init__(self, note_id: str) -> None:
        super().__init__(f"Note '{note_id}' was not found.")


class TaskNotFound(AppError):
    """No task has this id."""

    status_code = 404
    code = "task_not_found"

    def __init__(self, task_id: str) -> None:
        super().__init__(f"Task '{task_id}' was not found.")


class FolderNotFound(AppError):
    """No folder has this id."""

    status_code = 404
    code = "folder_not_found"

    def __init__(self, folder_id: str) -> None:
        super().__init__(f"Folder '{folder_id}' was not found.")


class InvalidRequest(AppError):
    """A request value is well-formed but not allowed (e.g. a blank name)."""

    status_code = 422
    code = "invalid_request"


class InvalidSettings(AppError):
    """A settings update did not pass validation."""

    status_code = 422
    code = "invalid_settings"


class FileNotFound(AppError):
    """No uploaded file has this id."""

    status_code = 404
    code = "file_not_found"

    def __init__(self, file_id: str) -> None:
        super().__init__(f"File {file_id} was not found.")


class UnsupportedFileType(AppError):
    """The upload is not a file type the app can read."""

    status_code = 415
    code = "unsupported_file_type"

    def __init__(self, filename: str, allowed: list[str]) -> None:
        super().__init__(f"Can't read “{filename}”. Supported files: {', '.join(allowed)}.")


class FileTooLarge(AppError):
    """The upload is bigger than MAX_UPLOAD_MB."""

    status_code = 413
    code = "file_too_large"

    def __init__(self, max_mb: int) -> None:
        super().__init__(f"The file is larger than {max_mb} MB. Pick a smaller file.")


class FactNotFound(AppError):
    """No remembered fact with this id in this project."""

    status_code = 404
    code = "fact_not_found"

    def __init__(self, fact_id: str) -> None:
        super().__init__(f"Fact {fact_id} was not found.")


class RoleNotFound(AppError):
    """No role with this id (built in or made by the user)."""

    status_code = 404
    code = "role_not_found"

    def __init__(self, role_id: str) -> None:
        super().__init__(f"Role {role_id} was not found.")


class FileAlreadyAdded(AppError):
    """The same file (same bytes) is already in this chat."""

    status_code = 409
    code = "file_already_added"

    def __init__(self, name: str) -> None:
        super().__init__(f'"{name}" is already in this chat.')


class ChatFilesTooLarge(AppError):
    """Adding the file would pass the chat's total size limit (Settings → Documents)."""

    status_code = 413
    code = "chat_files_too_large"

    def __init__(self, max_mb: int) -> None:
        super().__init__(
            f"This chat's files would pass {max_mb} MB in total. Remove a file, "
            "start a new chat, or raise the limit in Settings → Documents."
        )


class FileContentMismatch(AppError):
    """The file's content doesn't match its extension (e.g. a renamed program)."""

    status_code = 415
    code = "file_content_mismatch"

    def __init__(self, filename: str) -> None:
        super().__init__(
            f"“{filename}” doesn't look like a real {filename.rsplit('.', 1)[-1]} file."
        )


class ForeignOrigin(AppError):
    """A change was sent by another website's page, not by this app."""

    status_code = 403
    code = "foreign_origin"

    def __init__(self) -> None:
        super().__init__("This request came from another website, so it was refused.")


class RateLimited(AppError):
    """Too many requests in a short time."""

    status_code = 429
    code = "rate_limited"

    def __init__(self) -> None:
        super().__init__("Too many requests at once. Wait a moment and try again.")


class AppLocked(AppError):
    """The PIN lock is on and the app hasn't been unlocked."""

    status_code = 423
    code = "app_locked"

    def __init__(self) -> None:
        super().__init__("The app is locked. Enter your PIN to unlock it.")


class DecryptionFailed(AppError):
    """Stored data didn't decrypt: the key is wrong or the data was changed."""

    status_code = 500
    code = "decryption_failed"

    def __init__(self) -> None:
        super().__init__("Some saved data couldn't be decrypted. It may be damaged.")


class WrongPin(AppError):
    """The PIN doesn't match."""

    status_code = 401
    code = "wrong_pin"

    def __init__(self) -> None:
        super().__init__("That PIN is not right. Try again.")


class TooManyPinAttempts(AppError):
    """Several wrong PINs in a row: wait before the next try."""

    status_code = 429
    code = "too_many_pin_attempts"

    def __init__(self, seconds: int) -> None:
        super().__init__(f"Too many wrong PINs. Wait {seconds} seconds and try again.")


class LockStateConflict(AppError):
    """Turning the lock on when it's on, or off when it's off."""

    status_code = 409
    code = "lock_state_conflict"


class FileUnreadable(AppError):
    """The file has the right type but its content can't be read (damaged, locked, empty)."""

    status_code = 422
    code = "file_unreadable"


class GrammarReplyInvalid(AppError):
    """The grammar model's reply was not the JSON shape we asked for."""

    status_code = 502
    code = "grammar_reply_invalid"

    def __init__(self) -> None:
        super().__init__("The grammar model returned an unexpected reply.")


class FileNotReady(AppError):
    """The chat has a file, but it can't be used for answers (still indexing, or failed)."""

    status_code = 409
    code = "file_not_ready"


class LetterNotFound(AppError):
    """No letter has this id."""

    status_code = 404
    code = "letter_not_found"

    def __init__(self, letter_id: str) -> None:
        super().__init__(f"Letter '{letter_id}' was not found.")


class TemplateNotFound(AppError):
    """No template has this id."""

    status_code = 404
    code = "template_not_found"

    def __init__(self, template_id: str) -> None:
        super().__init__(f"Template '{template_id}' was not found.")


class InvalidTemplate(AppError):
    """The upload is not a Word (.docx) file that can be read."""

    status_code = 422
    code = "invalid_template"

    def __init__(self) -> None:
        super().__init__("This isn't a Word file the app can read. Save it as .docx and try again.")


class FieldTextNotFound(AppError):
    """The text to turn into a field is not in the template (it may span two paragraphs)."""

    status_code = 422
    code = "field_text_not_found"

    def __init__(self) -> None:
        super().__init__(
            "That text wasn't found in one paragraph of the template. Pick text inside one line."
        )


class FolderRefused(AppError):
    """The path is not a folder the app may open (missing, a system folder, too broad)."""

    status_code = 422
    code = "folder_refused"


class WorkspaceNotLinked(AppError):
    """The project has no folder on this computer."""

    status_code = 404
    code = "workspace_not_linked"

    def __init__(self) -> None:
        super().__init__("This project has no folder on this computer yet. Link one first.")


class PathRefused(AppError):
    """A file path outside the linked folder, a link out of it, or a secret file."""

    status_code = 422
    code = "path_refused"


class NotEditable(AppError):
    """The file can't be changed: not text, not UTF-8, or too big."""

    status_code = 422
    code = "not_editable"


class ChangeNotFound(AppError):
    """No proposed change has this id."""

    status_code = 404
    code = "change_not_found"

    def __init__(self, change_id: str) -> None:
        super().__init__(f"Change '{change_id}' was not found.")


class FileChangedSince(AppError):
    """The file on disk is not the version the change was made for (edited meanwhile)."""

    status_code = 409
    code = "file_changed_since"

    def __init__(self, relative: str) -> None:
        super().__init__(
            f"{relative} was changed outside the app since. Nothing was written; "
            "ask for the change again."
        )


class ChangeNotAllowed(AppError):
    """The change is not in a state that allows this (e.g. undo before apply)."""

    status_code = 409
    code = "change_not_allowed"


class NoChangesProposed(AppError):
    """The model proposed no edit that could be placed in the files."""

    status_code = 422
    code = "no_changes_proposed"

    def __init__(self) -> None:
        super().__init__(
            "The model found nothing to change, or its edits didn't match the files. "
            "Say exactly what should change, or pick the file it is in."
        )


class ScanNotFound(AppError):
    """No scan or problem has this id."""

    status_code = 404
    code = "scan_not_found"

    def __init__(self, scan_id: str) -> None:
        super().__init__(f"Scan '{scan_id}' was not found.")


class ScannerFailed(AppError):
    """A scanning tool could not run or gave output the app can't read."""

    status_code = 502
    code = "scanner_failed"


class DownloadFailed(AppError):
    """A scanner or its security data could not be downloaded (or failed its checksum)."""

    status_code = 502
    code = "download_failed"


class NoScannerReady(AppError):
    """No scanner can run yet."""

    status_code = 409
    code = "no_scanner_ready"

    def __init__(self) -> None:
        super().__init__('No scanner is ready. Press "Get scanners" or "Update security data".')

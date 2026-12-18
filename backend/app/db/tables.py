"""SQLite tables (SQLModel). Only repositories use these."""

from datetime import date, datetime

from sqlmodel import Field, SQLModel


class ConversationRow(SQLModel, table=True):
    """A saved chat."""

    __tablename__ = "conversation"

    id: str = Field(primary_key=True)
    title: str
    pinned: bool = Field(default=False)
    folder_id: str | None = Field(default=None, index=True)
    role_id: str | None = Field(default=None)
    created_at: datetime
    updated_at: datetime = Field(index=True)


class FolderRow(SQLModel, table=True):
    """A sidebar folder."""

    __tablename__ = "folder"

    id: str = Field(primary_key=True)
    name: str
    created_at: datetime
    instructions: str = Field(default="")  # through the cipher, like chat text
    default_role_id: str | None = Field(default=None)


class MessageRow(SQLModel, table=True):
    """One message of a conversation."""

    __tablename__ = "message"

    id: str = Field(primary_key=True)
    conversation_id: str = Field(foreign_key="conversation.id", index=True)
    role: str
    content: str
    mode: str
    sources_json: str | None = Field(default=None)
    created_at: datetime = Field(index=True)


class SettingRow(SQLModel, table=True):
    """One settings group, stored as JSON text."""

    __tablename__ = "setting"

    key: str = Field(primary_key=True)
    value: str


class FileRow(SQLModel, table=True):
    """An uploaded file and its indexing status."""

    __tablename__ = "file"

    id: str = Field(primary_key=True)
    # The chat it belongs to (a chat can hold many files).
    conversation_id: str | None = Field(default=None, index=True)
    project_id: str | None = Field(default=None, index=True)
    original_name: str
    # SHA-256 of the bytes, to skip a file already in the chat.
    content_hash: str = Field(default="")
    extension: str
    mime: str
    size_bytes: int
    status: str = Field(index=True)
    page_count: int = 0
    chunk_count: int = 0
    error_msg: str | None = Field(default=None)
    created_at: datetime
    folder_path: str | None = Field(default=None)
    folder_stamp: str = Field(default="")


class UsageRow(SQLModel, table=True):
    """One model call and what it cost (for the dashboard)."""

    __tablename__ = "usage"

    id: int | None = Field(default=None, primary_key=True)
    kind: str = Field(index=True)
    model: str
    prompt_tokens: int
    output_tokens: int
    eval_ms: int
    total_ms: int
    created_at: datetime = Field(index=True)


class LockRow(SQLModel, table=True):
    """The wrapped data key (one row, only while the PIN lock is on)."""

    __tablename__ = "app_lock"

    id: str = Field(primary_key=True)
    salt: str
    blob: str


class RoleRow(SQLModel, table=True):
    """A role the user made by copying a built-in one (built-in roles live in code)."""

    __tablename__ = "role"

    id: str = Field(primary_key=True)
    name: str
    base: str
    instructions: str = Field(default="")  # through the cipher, like chat text
    answer_format: str | None = Field(default=None)
    created_at: datetime


class MemoryFactRow(SQLModel, table=True):
    """One fact a project remembers."""

    __tablename__ = "memory_fact"

    id: str = Field(primary_key=True)
    project_id: str = Field(index=True)
    text: str  # through the cipher, like chat text
    pinned: bool = Field(default=False)
    source_conversation_id: str | None = Field(default=None)
    created_at: datetime


class NoteRow(SQLModel, table=True):
    """A Markdown note in a project."""

    __tablename__ = "note"

    id: str = Field(primary_key=True)
    project_id: str = Field(index=True)
    title: str  # through the cipher, like chat text
    body: str  # through the cipher
    created_at: datetime
    updated_at: datetime


class TaskRow(SQLModel, table=True):
    """A to-do in a project, with an optional due date and reminder."""

    __tablename__ = "task"

    id: str = Field(primary_key=True)
    project_id: str = Field(index=True)
    title: str  # through the cipher
    done: bool = Field(default=False)
    due_date: date | None = Field(default=None)
    remind_at: datetime | None = Field(default=None, index=True)
    repeat: str = Field(default="none")
    reminded: bool = Field(default=False)
    reminder_missed: bool = Field(default=False)
    created_at: datetime


class LetterRow(SQLModel, table=True):
    """A letter from the rich-text editor."""

    __tablename__ = "letter"

    id: str = Field(primary_key=True)
    title: str  # through the cipher, like chat text
    html: str  # through the cipher
    created_at: datetime
    updated_at: datetime = Field(index=True)


class TemplateRow(SQLModel, table=True):
    """An uploaded Word template; its file is data/templates/{id}.docx."""

    __tablename__ = "template"

    id: str = Field(primary_key=True)
    name: str  # through the cipher
    fields: str  # JSON list of placeholder names, through the cipher
    created_at: datetime = Field(index=True)


class LinkedFolderRow(SQLModel, table=True):
    """The folder on this computer a project reads from."""

    __tablename__ = "linked_folder"

    project_id: str = Field(primary_key=True)
    path: str
    linked_at: datetime
    indexed_at: datetime | None = Field(default=None)
    skipped: int = 0


class ChangeSetRow(SQLModel, table=True):
    """Changes proposed for one request."""

    __tablename__ = "change_set"

    id: str = Field(primary_key=True)
    project_id: str = Field(index=True)
    request: str  # through the cipher
    summary: str  # through the cipher
    created_at: datetime = Field(index=True)


class FileChangeRow(SQLModel, table=True):
    """One file's proposed change."""

    __tablename__ = "file_change"

    id: str = Field(primary_key=True)
    change_set_id: str = Field(index=True)
    relative: str
    before_sha256: str
    before_text: str  # through the cipher
    after_text: str  # through the cipher
    status: str
    after_sha256: str = ""


class ScanRow(SQLModel, table=True):
    """One scan of a project's folder (the latest per project is kept)."""

    __tablename__ = "scan"

    id: str = Field(primary_key=True)
    project_id: str = Field(index=True)
    started_at: datetime
    status: str
    scanners: str  # JSON list
    notes: str  # JSON list, through the cipher


class FindingRow(SQLModel, table=True):
    """One problem a scan found."""

    __tablename__ = "finding"

    id: str = Field(primary_key=True)
    scan_id: str = Field(index=True)
    position: int  # the report's order: worst first
    scanner: str
    rule: str
    severity: str
    path: str
    line: int | None = Field(default=None)
    title: str  # through the cipher
    detail: str  # through the cipher
    fix_hint: str  # through the cipher
    shows_code: bool = True
    explanation: str = ""  # through the cipher

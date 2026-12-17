"""Request/response shapes for notes, tasks, reminders and the Today view."""

from datetime import date, datetime

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from app.core.constants import MAX_NOTE_LENGTH, MAX_TASK_TITLE_LENGTH, MAX_TITLE_LENGTH
from app.domain.enums import Repeat


class NoteIn(BaseModel):
    """POST /api/folders/{id}/notes body."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(default="", max_length=MAX_TITLE_LENGTH)
    body: str = Field(default="", max_length=MAX_NOTE_LENGTH)


class NoteUpdate(BaseModel):
    """PATCH /api/notes/{id} body: only the fields sent change."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, max_length=MAX_TITLE_LENGTH)
    body: str | None = Field(default=None, max_length=MAX_NOTE_LENGTH)


class NoteOut(BaseModel):
    """A note."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    title: str
    body: str
    created_at: datetime
    updated_at: datetime


class TaskIn(BaseModel):
    """POST /api/folders/{id}/tasks body. `remind_at` must carry its time zone."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=MAX_TASK_TITLE_LENGTH)
    due_date: date | None = None
    remind_at: AwareDatetime | None = None
    repeat: Repeat = Repeat.NONE


class TaskUpdate(BaseModel):
    """PATCH /api/tasks/{id} body: only the fields sent change (null clears a date)."""

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=MAX_TASK_TITLE_LENGTH)
    done: bool | None = None
    due_date: date | None = None
    remind_at: AwareDatetime | None = None
    repeat: Repeat | None = None


class TaskOut(BaseModel):
    """A task with its reminder."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    title: str
    done: bool
    due_date: date | None
    remind_at: datetime | None
    repeat: Repeat
    reminded: bool
    reminder_missed: bool
    created_at: datetime


class ReminderOut(BaseModel):
    """A reminder to show now; `missed` = its time passed while the app was closed."""

    task_id: str
    project_id: str
    title: str
    remind_at: datetime
    missed: bool


class TodayOut(BaseModel):
    """GET /api/today: what needs attention, across every project."""

    overdue: list[TaskOut]
    due_today: list[TaskOut]
    upcoming_reminders: list[TaskOut]
    missed_reminders: list[TaskOut]

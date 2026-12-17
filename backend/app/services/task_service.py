"""A project's tasks: title, due date, done, and an optional (repeating) reminder."""

from dataclasses import replace
from datetime import UTC, datetime

from app.core.errors import FolderNotFound, TaskNotFound
from app.domain.interfaces import FolderRepository, TaskRepository
from app.domain.models import Task, new_id, utc_now
from app.schemas.planner import TaskIn, TaskOut, TaskUpdate


def as_utc_time(value: datetime | None) -> datetime | None:
    """Reminder times are kept in UTC (the request carries the user's time zone)."""
    return value.astimezone(UTC) if value else None


class TaskService:
    """Lists, adds, changes and deletes tasks; implements ProjectPart."""

    def __init__(self, tasks: TaskRepository, folders: FolderRepository) -> None:
        self._tasks = tasks
        self._folders = folders

    def list(self, project_id: str) -> list[TaskOut]:
        """The project's tasks, oldest first."""
        self._require_project(project_id)
        return [TaskOut.model_validate(t) for t in self._tasks.list_for_project(project_id)]

    def create(self, project_id: str, body: TaskIn) -> TaskOut:
        """Add a task to the project."""
        self._require_project(project_id)
        task = Task(
            id=new_id(),
            project_id=project_id,
            title=body.title.strip(),
            created_at=utc_now(),
            due_date=body.due_date,
            remind_at=as_utc_time(body.remind_at),
            repeat=body.repeat,
        )
        return TaskOut.model_validate(self._tasks.save(task))

    def update(self, task_id: str, body: TaskUpdate) -> TaskOut:
        """Change only the fields sent; a new reminder time is shown again when it comes."""
        task, sent = self._get(task_id), body.model_fields_set
        if "title" in sent and body.title is not None:
            task = replace(task, title=body.title.strip())
        if "done" in sent and body.done is not None:
            task = replace(task, done=body.done, reminder_missed=False)
        if "due_date" in sent:
            task = replace(task, due_date=body.due_date)
        if "remind_at" in sent:
            task = replace(
                task, remind_at=as_utc_time(body.remind_at), reminded=False, reminder_missed=False
            )
        if "repeat" in sent and body.repeat is not None:
            task = replace(task, repeat=body.repeat)
        return TaskOut.model_validate(self._tasks.save(task))

    def delete(self, task_id: str) -> None:
        """Delete a task (and its reminder)."""
        if not self._tasks.delete(task_id):
            raise TaskNotFound(task_id)

    async def forget_project(self, project_id: str) -> None:
        """Delete every task of a project (the project is being deleted)."""
        for task in self._tasks.list_for_project(project_id):
            self._tasks.delete(task.id)

    def _get(self, task_id: str) -> Task:
        task = self._tasks.get(task_id)
        if task is None:
            raise TaskNotFound(task_id)
        return task

    def _require_project(self, project_id: str) -> None:
        if self._folders.get(project_id) is None:
            raise FolderNotFound(project_id)

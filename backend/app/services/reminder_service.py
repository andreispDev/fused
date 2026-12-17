"""Which reminders are due now, marking them shown (repeats move on), and the Today view.

Nothing here runs on a timer: the desktop shell (tray) and, in website mode, the open page ask
`due()` every few seconds and show what it returns. The time is the database's, so a reminder
whose time passed while the app was closed is returned at the next start, marked `missed`.
"""

from collections.abc import Callable, Iterable
from dataclasses import replace
from datetime import date, datetime, timedelta

from app.core.constants import REMINDER_MISSED_AFTER_MINUTES, UPCOMING_REMINDER_DAYS
from app.core.errors import TaskNotFound
from app.domain.enums import Repeat
from app.domain.interfaces import TaskRepository
from app.domain.models import Task, utc_now
from app.schemas.planner import ReminderOut, TaskOut, TodayOut

Clock = Callable[[], datetime]
REPEAT_STEP = {Repeat.DAILY: timedelta(days=1), Repeat.WEEKLY: timedelta(weeks=1)}
MISSED_AFTER = timedelta(minutes=REMINDER_MISSED_AFTER_MINUTES)


def next_time(remind_at: datetime, step: timedelta, now: datetime) -> datetime:
    """The first repeat after `now` (repeats missed while the app was closed are skipped)."""
    later = remind_at + step
    while later <= now:
        later += step
    return later


class ReminderService:
    """Due reminders and the Today view, across every project."""

    def __init__(self, tasks: TaskRepository, clock: Clock = utc_now) -> None:
        self._tasks = tasks
        self._clock = clock

    def due(self) -> list[ReminderOut]:
        """Reminders to show now, oldest first."""
        now = self._clock()
        return [self._reminder(task, now) for task in self._tasks.list_reminders_due(now)]

    def shown(self, task_id: str) -> None:
        """A reminder was shown: a repeating one moves to its next time, others are done."""
        task = self._tasks.get(task_id)
        if task is None or task.remind_at is None:
            raise TaskNotFound(task_id)
        now, remind_at = self._clock(), task.remind_at
        missed = remind_at < now - MISSED_AFTER
        step = REPEAT_STEP.get(task.repeat)
        if step is None:
            task = replace(task, reminded=True, reminder_missed=missed)
        else:
            task = replace(task, remind_at=next_time(remind_at, step, now), reminded=False)
            task = replace(task, reminder_missed=missed)
        self._tasks.save(task)

    def today(self, local_date: date) -> TodayOut:
        """Overdue and due-today tasks, reminders in the next days, and missed ones."""
        now, tasks = self._clock(), self._tasks.list_open()
        until = now + timedelta(days=UPCOMING_REMINDER_DAYS)
        dated = sorted((t for t in tasks if t.due_date), key=lambda t: t.due_date or local_date)
        reminders = sorted(
            (t for t in tasks if t.remind_at and not t.reminded and now < t.remind_at <= until),
            key=lambda t: t.remind_at or now,
        )
        return TodayOut(
            overdue=_out(t for t in dated if t.due_date and t.due_date < local_date),
            due_today=_out(t for t in dated if t.due_date == local_date),
            upcoming_reminders=_out(reminders),
            missed_reminders=_out(t for t in tasks if t.reminder_missed),
        )

    @staticmethod
    def _reminder(task: Task, now: datetime) -> ReminderOut:
        remind_at = task.remind_at or now
        return ReminderOut(
            task_id=task.id,
            project_id=task.project_id,
            title=task.title,
            remind_at=remind_at,
            missed=remind_at < now - MISSED_AFTER,
        )


def _out(tasks: Iterable[Task]) -> list[TaskOut]:
    return [TaskOut.model_validate(task) for task in tasks]

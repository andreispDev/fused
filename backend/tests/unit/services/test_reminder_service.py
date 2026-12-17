"""Reminders: due on time, repeats move on, missed ones survive a restart, locked titles hide."""

from datetime import UTC, date, datetime, timedelta

from app.core.constants import LOCKED_REMINDER_TITLE
from app.core.errors import AppLocked
from app.db.engine import SessionFactory
from app.db.tables import FolderRow
from app.domain.enums import Repeat
from app.domain.models import Task
from app.repositories.task_repo import SqlTaskRepository
from app.services.reminder_service import ReminderService

NINE = datetime(2026, 12, 18, 9, 0, tzinfo=UTC)


class PlainText:
    """A cipher that stores text as it is."""

    def seal(self, text: str) -> str:
        return text

    def open(self, text: str) -> str:
        return text


class Locked(PlainText):
    """A cipher whose key is not loaded (the PIN lock is on)."""

    def open(self, text: str) -> str:
        raise AppLocked()


def task(remind_at: datetime, repeat: Repeat = Repeat.NONE, title: str = "Study") -> Task:
    return Task("t1", "p1", title, NINE - timedelta(days=1), remind_at=remind_at, repeat=repeat)


def service(sessions: SessionFactory, now: datetime) -> tuple[ReminderService, SqlTaskRepository]:
    with sessions() as session:
        if session.get(FolderRow, "p1") is None:
            session.add(FolderRow(id="p1", name="School", created_at=NINE))
            session.commit()
    tasks = SqlTaskRepository(sessions, PlainText())
    return ReminderService(tasks, clock=lambda: now), tasks


def test_a_reminder_is_due_at_its_time_and_not_before(sessions: SessionFactory) -> None:
    early, tasks = service(sessions, NINE - timedelta(seconds=1))
    tasks.save(task(NINE))
    on_time, _ = service(sessions, NINE)

    assert early.due() == []
    [reminder] = on_time.due()
    assert (reminder.title, reminder.missed) == ("Study", False)


def test_a_shown_reminder_is_not_shown_again(sessions: SessionFactory) -> None:
    reminders, tasks = service(sessions, NINE)
    tasks.save(task(NINE))

    reminders.shown("t1")

    assert reminders.due() == []
    assert reminders.today(date(2026, 12, 18)).missed_reminders == []


def test_a_daily_reminder_moves_to_tomorrow(sessions: SessionFactory) -> None:
    reminders, tasks = service(sessions, NINE)
    tasks.save(task(NINE, Repeat.DAILY))

    reminders.shown("t1")

    moved = tasks.get("t1")
    assert moved and moved.remind_at == NINE + timedelta(days=1) and not moved.reminded


def test_a_reminder_missed_while_closed_is_shown_after_a_restart(sessions: SessionFactory) -> None:
    _, tasks = service(sessions, NINE - timedelta(hours=1))
    tasks.save(task(NINE))  # the app is closed at 9:00 ...

    after_restart, _ = service(sessions, NINE + timedelta(hours=3))  # ... and opened at 12:00
    [reminder] = after_restart.due()
    after_restart.shown(reminder.task_id)

    assert reminder.missed
    [missed] = after_restart.today(date(2026, 12, 18)).missed_reminders
    assert missed.id == "t1"


def test_a_weekly_reminder_missed_for_weeks_skips_to_the_next_one(sessions: SessionFactory) -> None:
    reminders, tasks = service(sessions, NINE + timedelta(days=15))
    tasks.save(task(NINE, Repeat.WEEKLY))

    reminders.shown("t1")

    moved = tasks.get("t1")
    assert moved and moved.remind_at == NINE + timedelta(weeks=3)


def test_while_locked_reminders_still_come_without_their_titles(sessions: SessionFactory) -> None:
    _, tasks = service(sessions, NINE)
    tasks.save(task(NINE, title="Pay rent"))
    locked = ReminderService(SqlTaskRepository(sessions, Locked()), clock=lambda: NINE)

    [reminder] = locked.due()

    assert reminder.title == LOCKED_REMINDER_TITLE

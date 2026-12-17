"""Reminders due now (asked by the tray and the page), and the Today view."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_reminder_service
from app.schemas.planner import ReminderOut, TodayOut
from app.services.reminder_service import ReminderService

router = APIRouter(tags=["reminders"])
Service = Annotated[ReminderService, Depends(get_reminder_service)]


@router.get("/reminders/due")
def due_reminders(service: Service) -> list[ReminderOut]:
    """Reminders to show now; missed ones (time passed while closed) are marked."""
    return service.due()


@router.post("/reminders/{task_id}/shown", status_code=status.HTTP_204_NO_CONTENT)
def reminder_shown(task_id: str, service: Service) -> Response:
    """The reminder was shown: a repeating one moves to its next time."""
    service.shown(task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/today")
def today(local_date: date, service: Service) -> TodayOut:
    """Overdue and due tasks, upcoming and missed reminders. `local_date`: the user's today."""
    return service.today(local_date)

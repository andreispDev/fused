"""Project tasks: /api/folders/{id}/tasks and /api/tasks/{id}."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_task_service
from app.schemas.planner import TaskIn, TaskOut, TaskUpdate
from app.services.task_service import TaskService

router = APIRouter(tags=["tasks"])
Service = Annotated[TaskService, Depends(get_task_service)]


@router.get("/folders/{folder_id}/tasks")
def list_tasks(folder_id: str, service: Service) -> list[TaskOut]:
    """The project's tasks, oldest first."""
    return service.list(folder_id)


@router.post("/folders/{folder_id}/tasks", status_code=status.HTTP_201_CREATED)
def create_task(folder_id: str, body: TaskIn, service: Service) -> TaskOut:
    """Add a task (with an optional due date and reminder)."""
    return service.create(folder_id, body)


@router.patch("/tasks/{task_id}")
def update_task(task_id: str, body: TaskUpdate, service: Service) -> TaskOut:
    """Change a task: title, done, due date, reminder or repeat."""
    return service.update(task_id, body)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: str, service: Service) -> Response:
    """Delete a task."""
    service.delete(task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

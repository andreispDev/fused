"""/api/roles: built-in roles and the user's own."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.core.container import get_role_service
from app.schemas.roles import RoleIn, RoleOut
from app.services.role_service import RoleService

router = APIRouter(prefix="/roles", tags=["roles"])
Service = Annotated[RoleService, Depends(get_role_service)]


@router.get("")
def list_roles(service: Service) -> list[RoleOut]:
    """Built-in roles first, then the user's."""
    return service.list()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_role(body: RoleIn, service: Service) -> RoleOut:
    """Make a role (usually a copy of a built-in one)."""
    return service.create(body)


@router.patch("/{role_id}")
def update_role(role_id: str, body: RoleIn, service: Service) -> RoleOut:
    """Change one of the user's roles."""
    return service.update(role_id, body)


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(role_id: str, service: Service) -> Response:
    """Delete one of the user's roles; its chats go back to the built-in base."""
    service.delete(role_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

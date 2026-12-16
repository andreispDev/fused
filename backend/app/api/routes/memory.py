"""GET/DELETE /api/memory: the facts remembered about the user across chats."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.container import get_user_memory
from app.schemas.memory import MemoryOut
from app.services.user_memory import UserMemory

router = APIRouter(prefix="/memory", tags=["memory"])
Memory = Annotated[UserMemory, Depends(get_user_memory)]


@router.get("")
def get_memory(memory: Memory) -> MemoryOut:
    """Every remembered fact."""
    return MemoryOut(facts=memory.facts())


@router.delete("/{index}")
def forget_fact(index: int, memory: Memory) -> MemoryOut:
    """Forget one fact (by its place in the list)."""
    return MemoryOut(facts=memory.forget(index))


@router.delete("")
def forget_everything(memory: Memory) -> MemoryOut:
    """Forget every fact."""
    return MemoryOut(facts=memory.forget_all())

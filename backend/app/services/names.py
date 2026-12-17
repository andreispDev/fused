"""Names the user types: chat titles, folder and role names."""

from app.core.errors import InvalidRequest


def clean_name(name: str) -> str:
    """The name without outer spaces; refuses a name that is only spaces."""
    cleaned = name.strip()
    if not cleaned:
        raise InvalidRequest("A name can't be empty.")
    return cleaned

"""A folder's text file as blocks of lines, each numbered by its first line (for path:line)."""

from app.domain.models import Page


def line_sections(text: str, lines_per_section: int) -> list[Page]:
    """Blocks of lines; empty blocks are left out, numbers stay true to the file."""
    lines = text.splitlines()
    pages = []
    for start in range(0, len(lines), lines_per_section):
        block = "\n".join(lines[start : start + lines_per_section])
        if block.strip():
            pages.append(Page(number=start + 1, text=block))
    return pages

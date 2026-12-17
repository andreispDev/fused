"""A project's Markdown notes."""

from dataclasses import replace

from app.core.constants import UNTITLED_NOTE
from app.core.errors import FolderNotFound, NoteNotFound
from app.domain.interfaces import FolderRepository, NoteRepository
from app.domain.models import Note, new_id, utc_now
from app.schemas.planner import NoteIn, NoteOut, NoteUpdate


def title_of(title: str) -> str:
    """The note's title, or "Untitled note"."""
    return title.strip() or UNTITLED_NOTE


class NoteService:
    """Lists, writes and deletes notes; implements ProjectPart."""

    def __init__(self, notes: NoteRepository, folders: FolderRepository) -> None:
        self._notes = notes
        self._folders = folders

    def list(self, project_id: str) -> list[NoteOut]:
        """The project's notes, last changed first."""
        self._require_project(project_id)
        return [NoteOut.model_validate(n) for n in self._notes.list_for_project(project_id)]

    def create(self, project_id: str, body: NoteIn) -> NoteOut:
        """Start a note in the project."""
        self._require_project(project_id)
        now = utc_now()
        note = Note(new_id(), project_id, title_of(body.title), body.body, now, now)
        return NoteOut.model_validate(self._notes.save(note))

    def update(self, note_id: str, body: NoteUpdate) -> NoteOut:
        """Change a note's title and/or text."""
        note = self._get(note_id)
        if body.title is not None:
            note = replace(note, title=title_of(body.title))
        if body.body is not None:
            note = replace(note, body=body.body)
        return NoteOut.model_validate(self._notes.save(replace(note, updated_at=utc_now())))

    def delete(self, note_id: str) -> None:
        """Delete a note."""
        if not self._notes.delete(note_id):
            raise NoteNotFound(note_id)

    async def forget_project(self, project_id: str) -> None:
        """Delete every note of a project (the project is being deleted)."""
        for note in self._notes.list_for_project(project_id):
            self._notes.delete(note.id)

    def _get(self, note_id: str) -> Note:
        note = self._notes.get(note_id)
        if note is None:
            raise NoteNotFound(note_id)
        return note

    def _require_project(self, project_id: str) -> None:
        if self._folders.get(project_id) is None:
            raise FolderNotFound(project_id)

"""Letters written in the rich-text editor: list, write, change, delete."""

from dataclasses import replace

from app.core.constants import UNTITLED_LETTER
from app.core.errors import LetterNotFound
from app.domain.documents import Letter, LetterRepository
from app.domain.models import new_id, utc_now
from app.schemas.documents import LetterIn, LetterOut, LetterUpdate


def _out(letter: Letter) -> LetterOut:
    title = letter.title.strip() or UNTITLED_LETTER
    return LetterOut.model_validate(replace(letter, title=title))


class LetterService:
    """Letters are global: any chat or folder can use them."""

    def __init__(self, letters: LetterRepository) -> None:
        self._letters = letters

    def list(self) -> list[LetterOut]:
        """Every letter, last changed first."""
        return [_out(letter) for letter in self._letters.list_all()]

    def create(self, body: LetterIn) -> LetterOut:
        """Start a letter."""
        now = utc_now()
        letter = Letter(new_id(), body.title.strip(), body.html, now, now)
        return _out(self._letters.save(letter))

    def update(self, letter_id: str, body: LetterUpdate) -> LetterOut:
        """Change the title or the text."""
        letter = self._letters.get(letter_id)
        if letter is None:
            raise LetterNotFound(letter_id)
        title = letter.title if body.title is None else body.title.strip()
        html = letter.html if body.html is None else body.html
        changed = replace(letter, title=title, html=html, updated_at=utc_now())
        return _out(self._letters.save(changed))

    def delete(self, letter_id: str) -> None:
        """Delete a letter."""
        if not self._letters.delete(letter_id):
            raise LetterNotFound(letter_id)

    async def delete_all(self) -> None:
        """Delete every letter (the PIN was forgotten and everything is wiped)."""
        self._letters.delete_all()

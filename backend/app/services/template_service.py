"""Word templates: upload, see their fields, turn text into fields, fill them in."""

from dataclasses import dataclass, replace
from pathlib import Path

from app.core.constants import TEMPLATE_EXTENSION
from app.core.errors import (
    FieldTextNotFound,
    FileTooLarge,
    TemplateNotFound,
    UnsupportedFileType,
)
from app.domain.documents import Template, TemplateEngine, TemplateRepository
from app.domain.models import new_id, utc_now
from app.schemas.documents import TemplateOut, TemplateText

MEGABYTE = 1024 * 1024


@dataclass(frozen=True)
class TemplateStorage:
    """Where template files are kept, and the size limit of one."""

    folder: Path
    max_mb: int

    def path(self, template_id: str) -> Path:
        """data/templates/{id}.docx"""
        return self.folder / f"{template_id}{TEMPLATE_EXTENSION}"


def _name_of(filename: str) -> str:
    return Path(filename).stem.strip() or "Template"


class TemplateService:
    """Templates are global: one library for every chat and folder."""

    def __init__(
        self, templates: TemplateRepository, engine: TemplateEngine, storage: TemplateStorage
    ) -> None:
        self._templates = templates
        self._engine = engine
        self._storage = storage

    @property
    def max_bytes(self) -> int:
        """The largest template file accepted."""
        return self._storage.max_mb * MEGABYTE

    def list(self) -> list[TemplateOut]:
        """Every template, newest first."""
        return [TemplateOut.model_validate(t) for t in self._templates.list_all()]

    def upload(self, filename: str, data: bytes) -> TemplateOut:
        """Keep a Word file as a template; its {{placeholders}} become its fields."""
        if Path(filename).suffix.lower() != TEMPLATE_EXTENSION:
            raise UnsupportedFileType(filename, [TEMPLATE_EXTENSION])
        if len(data) > self.max_bytes:
            raise FileTooLarge(self._storage.max_mb)
        fields = self._engine.fields(data)  # raises InvalidTemplate for a file Word can't open
        template = Template(new_id(), _name_of(filename), tuple(fields), utc_now())
        self._write(template.id, data)
        return TemplateOut.model_validate(self._templates.save(template))

    def text(self, template_id: str) -> TemplateText:
        """The template's lines of text."""
        return TemplateText(paragraphs=self._engine.paragraphs(self._read(template_id)))

    def mark(self, template_id: str, text: str, field: str) -> TemplateOut:
        """Turn every copy of `text` into {{field}}, once, for templates without placeholders."""
        template = self._get(template_id)
        data, count = self._engine.mark(self._read(template_id), text, field)
        if count == 0:
            raise FieldTextNotFound()
        self._write(template_id, data)
        fields = tuple(self._engine.fields(data))
        return TemplateOut.model_validate(self._templates.save(replace(template, fields=fields)))

    def fill(self, template_id: str, values: dict[str, str]) -> tuple[str, bytes]:
        """(file name, Word file) with the fields filled; blank values are left as placeholders."""
        template = self._get(template_id)
        given = {name: value for name, value in values.items() if value.strip()}
        data = self._engine.fill(self._read(template_id), given)
        return f"{template.name}{TEMPLATE_EXTENSION}", data

    def fields_of(self, template_id: str) -> tuple[str, ...]:
        """The template's field names."""
        return self._get(template_id).fields

    def delete(self, template_id: str) -> None:
        """Delete a template and its file."""
        if not self._templates.delete(template_id):
            raise TemplateNotFound(template_id)
        self._storage.path(template_id).unlink(missing_ok=True)

    async def delete_all(self) -> None:
        """Delete every template (the PIN was forgotten and everything is wiped)."""
        self._templates.delete_all()
        for path in self._storage.folder.glob(f"*{TEMPLATE_EXTENSION}"):
            path.unlink(missing_ok=True)

    def _get(self, template_id: str) -> Template:
        template = self._templates.get(template_id)
        if template is None:
            raise TemplateNotFound(template_id)
        return template

    def _read(self, template_id: str) -> bytes:
        self._get(template_id)
        return self._storage.path(template_id).read_bytes()

    def _write(self, template_id: str, data: bytes) -> None:
        self._storage.folder.mkdir(parents=True, exist_ok=True)
        self._storage.path(template_id).write_bytes(data)

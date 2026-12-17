"""Changes to a linked folder's files: proposed by the model, approved file by file, undoable."""

from dataclasses import replace
from pathlib import Path

from pydantic import BaseModel, ValidationError

from app.core.constants import (
    CHANGE_MAX_TOKENS,
    CHANGE_NUM_CTX,
    CHANGE_TEMPERATURE,
    DEFAULT_CHAT_MODEL,
    MAX_CHANGE_CHARS,
)
from app.core.errors import (
    ChangeNotAllowed,
    ChangeNotFound,
    FileChangedSince,
    NoChangesProposed,
    NotEditable,
)
from app.domain.interfaces import LLM
from app.domain.models import GenerationOptions, new_id, utc_now
from app.domain.workspace import (
    ChangeSet,
    ChangeSetRepository,
    ChangeStatus,
    Edit,
    FileChange,
    FolderAccess,
)
from app.prompts.changes import change_messages
from app.schemas.settings import is_cloud_model
from app.schemas.workspace import ChangeSetOut, FileChangeOut
from app.services.settings_service import SettingsService
from app.services.text_edits import (
    apply_edits,
    diff_lines,
    editable_text,
    is_editable,
    newline_of,
    sha256,
    to_bytes,
)
from app.services.workspace_service import WorkspaceService


class _EditIn(BaseModel):
    file: str = ""
    find: str
    replace: str


class _Reply(BaseModel):
    summary: str = ""
    edits: list[_EditIn] = []


def _clean_path(path: str) -> str:
    return path.strip().replace("\\", "/").removeprefix("./")


def parse_reply(raw: str, paths: list[str]) -> tuple[str, dict[str, list[Edit]]]:
    """The summary and the edits per chosen file; ({}, "") if the reply isn't valid JSON."""
    try:
        reply = _Reply.model_validate_json(raw)
    except ValidationError:
        return "", {}
    edits: dict[str, list[Edit]] = {path: [] for path in paths}
    for item in reply.edits:
        path = paths[0] if len(paths) == 1 else _clean_path(item.file)
        if path in edits:
            edits[path].append(Edit(item.find, item.replace))
    return reply.summary.strip(), edits


def change_out(change: FileChange) -> FileChangeOut:
    """A change as the UI shows it: its diff and line counts."""
    diff = diff_lines(change.before_text, change.after_text, change.relative)
    lines = [line for line in diff if not line.startswith("@@")]
    return FileChangeOut(
        id=change.id,
        path=change.relative,
        status=change.status,
        diff=diff,
        added=sum(line.startswith("+") for line in lines),
        removed=sum(line.startswith("-") for line in lines),
    )


class BackupStore:
    """The old version of every changed file, so Undo restores it byte for byte."""

    def __init__(self, folder: Path) -> None:
        self._folder = folder

    def save(self, change_id: str, data: bytes) -> None:
        """Keep the bytes from before the change."""
        self._folder.mkdir(parents=True, exist_ok=True)
        self._path(change_id).write_bytes(data)

    def load(self, change_id: str) -> bytes:
        """The bytes from before the change, or ChangeNotAllowed if the backup is gone."""
        path = self._path(change_id)
        if not path.is_file():
            raise ChangeNotAllowed("The backup of this file is gone, so it can't be undone.")
        return path.read_bytes()

    def delete(self, change_ids: list[str]) -> None:
        """Drop backups no change refers to any more."""
        for change_id in change_ids:
            self._path(change_id).unlink(missing_ok=True)

    def _path(self, change_id: str) -> Path:
        return self._folder / f"{change_id}.bak"


class ChangeService:
    """Nothing is written until the user approves a file; the old version is backed up first."""

    def __init__(  # noqa: PLR0913  (store, folder, disk, model, settings, backups)
        self,
        changes: ChangeSetRepository,
        workspace: WorkspaceService,
        access: FolderAccess,
        llm: LLM,
        settings: SettingsService,
        backups: BackupStore,
    ) -> None:
        self._changes = changes
        self._workspace = workspace
        self._access = access
        self._llm = llm
        self._settings = settings
        self._backups = backups

    def change_sets(self, project_id: str) -> list[ChangeSetOut]:
        """The project's change sets, newest first."""
        self._workspace.root(project_id)
        return [self._out(change_set) for change_set in self._changes.list_for_project(project_id)]

    async def propose(self, project_id: str, request: str, paths: list[str]) -> ChangeSetOut:
        """Ask the model for edits; keep only those that match the files exactly once."""
        texts = self._read(project_id, list(dict.fromkeys(paths)))
        raw = await self._llm.complete(change_messages(request, texts), self._options())
        summary, edits = parse_reply(raw, list(texts))
        set_id, changes = new_id(), []
        for path, before in texts.items():
            after, placed = apply_edits(before, edits.get(path, []))
            if placed:
                data = self._access.read_bytes(self._workspace.root(project_id), path)
                changes.append(FileChange(new_id(), set_id, path, sha256(data), before, after))
        if not changes:
            raise NoChangesProposed()
        change_set = ChangeSet(set_id, project_id, request, summary, utc_now(), tuple(changes))
        return self._out(self._changes.save(change_set))

    def apply(self, change_id: str) -> FileChangeOut:
        """Write the approved change, after backing up the file as it is now."""
        change, root = self._find(change_id, ChangeStatus.PROPOSED)
        data = self._access.read_bytes(root, change.relative)
        if sha256(data) != change.before_sha256:
            raise FileChangedSince(change.relative)
        self._backups.save(change.id, data)
        new = to_bytes(change.after_text, newline_of(data))
        self._access.write_bytes(root, change.relative, new)
        applied = replace(change, status=ChangeStatus.APPLIED, after_sha256=sha256(new))
        return change_out(self._changes.save_change(applied))

    def reject(self, change_id: str) -> FileChangeOut:
        """Leave the file as it is."""
        change, _ = self._find(change_id, ChangeStatus.PROPOSED)
        return change_out(self._changes.save_change(replace(change, status=ChangeStatus.REJECTED)))

    def undo(self, change_id: str) -> FileChangeOut:
        """Put the old version back, if nobody changed the file since."""
        change, root = self._find(change_id, ChangeStatus.APPLIED)
        if sha256(self._access.read_bytes(root, change.relative)) != change.after_sha256:
            raise FileChangedSince(change.relative)
        self._access.write_bytes(root, change.relative, self._backups.load(change.id))
        return change_out(self._changes.save_change(replace(change, status=ChangeStatus.UNDONE)))

    def project_of(self, change_id: str) -> str:
        """The project a change belongs to (to read the file again after it)."""
        change = self._changes.get_change(change_id)
        change_set = self._changes.get(change.change_set_id) if change else None
        if change_set is None:
            raise ChangeNotFound(change_id)
        return change_set.project_id

    async def link_folder(self, project_id: str, path: str) -> None:
        """Link a folder; changes made for another folder are dropped (their paths differ)."""
        if await self._workspace.link(project_id, path):
            await self.forget_project(project_id)

    async def unlink_folder(self, project_id: str) -> None:
        """Forget the folder, its index and its changes. Nothing on disk is touched."""
        await self._workspace.unlink(project_id)
        await self.forget_project(project_id)

    async def forget_project(self, project_id: str) -> None:
        """The project is being deleted: drop its change sets and backups (without reading)."""
        self._backups.delete(self._changes.delete_for_project(project_id))

    def _read(self, project_id: str, paths: list[str]) -> dict[str, str]:
        root = self._workspace.root(project_id)
        texts: dict[str, str] = {}
        for path in paths:
            data = self._access.read_bytes(root, path)  # PathRefused first: secrets, outside
            if not is_editable(path):
                raise NotEditable(f"{path} is a document, not a text file, so it can't be changed.")
            texts[path] = editable_text(data, path)
        if sum(len(text) for text in texts.values()) > MAX_CHANGE_CHARS:
            raise NotEditable(
                "These files are too long for the model to change well. Pick fewer or smaller ones."
            )
        return texts

    def _find(self, change_id: str, wanted: ChangeStatus) -> tuple[FileChange, Path]:
        change = self._changes.get_change(change_id)
        if change is None:
            raise ChangeNotFound(change_id)
        if change.status != wanted:
            raise ChangeNotAllowed(f"This change is {change.status.value}; it can't do that now.")
        return change, self._workspace.root(self.project_of(change_id))

    def _options(self) -> GenerationOptions:
        """Always a local model: folder files never leave this computer for this."""
        model = self._settings.get().model
        options = model.generation_options(CHANGE_TEMPERATURE)
        local = DEFAULT_CHAT_MODEL if is_cloud_model(options.model) else options.model
        return replace(
            options,
            model=local,
            num_ctx=max(options.num_ctx, CHANGE_NUM_CTX),
            json_mode=True,
            max_tokens=CHANGE_MAX_TOKENS,
        )

    @staticmethod
    def _out(change_set: ChangeSet) -> ChangeSetOut:
        return ChangeSetOut(
            id=change_set.id,
            request=change_set.request,
            summary=change_set.summary,
            created_at=change_set.created_at,
            changes=[change_out(change) for change in change_set.changes],
        )

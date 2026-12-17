import { Eye, PenLine, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "../../../shared/components/IconButton";
import { Markdown } from "../../../shared/components/Markdown";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import type { Note } from "../../../shared/types/api";
import { useNoteDraft } from "../noteDraftStore";

const SAVE_AFTER_MS = 800;
const MAX_TITLE = 60; // core/constants.py MAX_TITLE_LENGTH

type Props = {
  note: Note;
  onSave: (changes: { title?: string; body?: string }) => void;
  onDelete: () => void;
};

/** Write a note in Markdown (saved a moment after typing stops), or preview it. */
export function NoteEditor({ note, onSave, onDelete }: Props) {
  const { draft, setDraft } = useNoteDraft();
  const [title, setTitle] = useState(note.title);
  const [isPreview, setIsPreview] = useState(false);
  const saved = useRef(note.body);
  const latest = useRef(draft);
  latest.current = draft;
  const settled = useDebounce(draft, SAVE_AFTER_MS);

  // The grammar pane reads (and fixes) the open note through the draft store.
  useEffect(() => {
    setDraft(note.body);
    saved.current = note.body;
    latest.current = note.body;
    return () => {
      // Opening another note (or leaving) right after typing: keep what was typed.
      if (latest.current !== saved.current) onSave({ body: latest.current });
      setDraft("");
    };
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps -- only when another note opens

  useEffect(() => {
    if (settled === saved.current) return;
    saved.current = settled;
    onSave({ body: settled });
  }, [settled, onSave]);

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-6 py-3">
        <input
          aria-label="Note title"
          value={title}
          maxLength={MAX_TITLE}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => title !== note.title && onSave({ title })}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-w-0 flex-1 bg-transparent text-base font-semibold tracking-tight outline-none placeholder:text-fg-subtle"
          placeholder="Untitled note"
        />
        <IconButton
          icon={isPreview ? PenLine : Eye}
          label={isPreview ? "Write" : "Preview"}
          size="sm"
          onClick={() => setIsPreview(!isPreview)}
        />
        <IconButton icon={Trash2} label="Delete note" size="sm" onClick={onDelete} />
      </div>
      {isPreview ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <Markdown text={draft || "*Nothing written yet.*"} />
        </div>
      ) : (
        <textarea
          aria-label="Note text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            "Write in Markdown: # Heading, - list, **bold**.\nThe grammar pane checks English as you type."
          }
          className="min-h-0 flex-1 resize-none bg-transparent px-6 py-4 text-sm leading-relaxed outline-none placeholder:text-fg-subtle"
        />
      )}
    </div>
  );
}

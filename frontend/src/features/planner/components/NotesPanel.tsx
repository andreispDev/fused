import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { useNotes } from "../hooks/useNotes";
import { NoteEditor } from "./NoteEditor";

/** A project's notes: the list on the left, the open note on the right. */
export function NotesPanel({ projectId }: { projectId: string }) {
  const notes = useNotes(projectId);
  const [openId, setOpenId] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const open = notes.notes.find((note) => note.id === openId) ?? notes.notes[0] ?? null;

  const start = async () => setOpenId((await notes.create()).id);

  return (
    <div className="flex h-full min-h-0">
      <div className="flex w-56 shrink-0 flex-col gap-2 border-r border-border p-3">
        <Button variant="secondary" className="justify-center" onClick={() => void start()}>
          <FilePlus2 className="size-4" aria-hidden="true" />
          New note
        </Button>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto" aria-label="Notes">
          {notes.notes.map((note) => (
            <li key={note.id}>
              <button
                type="button"
                aria-current={note.id === open?.id}
                onClick={() => setOpenId(note.id)}
                className={cn(
                  navRowClass,
                  "w-full text-fg-muted hover:bg-muted hover:text-fg",
                  note.id === open?.id && "bg-muted font-medium text-fg",
                )}
              >
                <span className="truncate">{note.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <NoteEditor
          key={open.id}
          note={open}
          onSave={(changes) => notes.save({ id: open.id, ...changes })}
          onDelete={() => setIsAsking(true)}
        />
      ) : (
        <p className="m-auto max-w-xs text-center text-sm text-fg-subtle">
          {notes.isLoading
            ? "Loading notes…"
            : "No notes yet. Start one to keep what you learn in this project."}
        </p>
      )}
      <ConfirmDialog
        title="Delete note?"
        message={`"${open?.title ?? ""}" will be deleted. This can't be undone.`}
        confirmLabel="Delete note"
        isOpen={isAsking}
        onConfirm={() => {
          if (open) notes.remove(open.id);
          setOpenId(null);
          setIsAsking(false);
        }}
        onCancel={() => setIsAsking(false)}
      />
    </div>
  );
}

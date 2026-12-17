import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { useLetters } from "../hooks/useLetters";
import { LetterEditor } from "./LetterEditor";

/** Every letter on the left, the open one on the right. */
export function LettersPanel() {
  const letters = useLetters();
  const [openId, setOpenId] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const open = letters.letters.find((letter) => letter.id === openId) ?? letters.letters[0] ?? null;
  const start = async () => setOpenId((await letters.create()).id);

  return (
    <div className="flex h-full min-h-0">
      <div className="flex w-56 shrink-0 flex-col gap-2 border-r border-border p-3">
        <Button variant="secondary" className="justify-center" onClick={() => void start()}>
          <FilePlus2 className="size-4" aria-hidden="true" />
          New letter
        </Button>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto" aria-label="Letters">
          {letters.letters.map((letter) => (
            <li key={letter.id}>
              <button
                type="button"
                aria-current={letter.id === open?.id}
                onClick={() => setOpenId(letter.id)}
                className={cn(
                  navRowClass,
                  "w-full text-fg-muted hover:bg-muted hover:text-fg",
                  letter.id === open?.id && "bg-muted font-medium text-fg",
                )}
              >
                <span className="truncate">{letter.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <LetterEditor
          key={open.id}
          letter={open}
          onSave={(changes) => letters.save({ id: open.id, ...changes })}
          onDelete={() => setIsAsking(true)}
        />
      ) : (
        <p className="m-auto max-w-xs text-center text-sm text-fg-subtle">
          {letters.isLoading
            ? "Loading letters…"
            : "No letters yet. Start one: the grammar pane checks it as you type."}
        </p>
      )}
      {letters.error && (
        <p className="sr-only" role="alert">
          {letters.error}
        </p>
      )}
      <ConfirmDialog
        title="Delete letter?"
        message={`"${open?.title ?? ""}" will be deleted. This can't be undone.`}
        confirmLabel="Delete letter"
        isOpen={isAsking}
        onConfirm={() => {
          if (open) letters.remove(open.id);
          setOpenId(null);
          setIsAsking(false);
        }}
        onCancel={() => setIsAsking(false)}
      />
    </div>
  );
}

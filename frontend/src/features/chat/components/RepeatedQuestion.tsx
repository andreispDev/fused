import { RotateCcw } from "lucide-react";

/** In place of a second bubble with the same question: a small "Explained again" line. */
export function RepeatedQuestion({ anchorId }: { anchorId: string }) {
  return (
    <p
      id={anchorId}
      className="flex animate-enter items-center justify-end gap-1.5 text-xs text-fg-subtle"
    >
      <RotateCcw className="size-3.5" aria-hidden="true" />
      Explained again
    </p>
  );
}

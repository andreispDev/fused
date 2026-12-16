import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

/** An answer that "Explain again" replaced: folded away, one click to open. */
export function FoldedAnswer({ anchorId, children }: { anchorId: string; children: ReactNode }) {
  return (
    <details id={anchorId} className="group animate-enter rounded-xl border border-border">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs text-fg-subtle transition-colors select-none hover:text-fg [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-3.5 transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        Earlier answer (explained again below)
      </summary>
      <div className="border-t border-border px-3 pt-3 pb-2">{children}</div>
    </details>
  );
}

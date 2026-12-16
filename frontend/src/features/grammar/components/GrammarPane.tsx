import { SpellCheck } from "lucide-react";

/** Window 2: grammar corrector. Placeholder until Phase 5. */
export function GrammarPane() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="grid size-11 place-items-center rounded-xl border border-border bg-elevated">
        <SpellCheck className="size-5 text-fg-subtle" aria-hidden="true" />
      </span>
      <p className="max-w-56 text-sm leading-relaxed text-fg-muted">
        Grammar suggestions for English text will appear here.
      </p>
    </div>
  );
}

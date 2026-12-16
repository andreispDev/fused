import type { ReactNode } from "react";

type Props = { top: ReactNode; bottom: ReactNode; bottomLabel: string };

/** Grammar pane at the bottom (Settings → Appearance → Grammar pane: Bottom). */
export function StackedPanes({ top, bottom, bottomLabel }: Props) {
  return (
    <div className="flex h-full flex-col">
      <section className="flex min-h-0 flex-1 flex-col">{top}</section>
      <section
        aria-label={bottomLabel}
        className="flex h-[35%] min-h-48 shrink-0 animate-fade flex-col border-t border-border bg-surface"
      >
        <h2 className="px-4 pt-3 pb-1 text-sm font-medium">{bottomLabel}</h2>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{bottom}</div>
      </section>
    </div>
  );
}

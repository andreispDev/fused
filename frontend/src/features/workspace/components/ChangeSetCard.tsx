import { Check, Undo2, X } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import type { ChangeSet, FileChange } from "../../../shared/types/api";
import type { ChangeAction } from "../api";
import { DiffView } from "./DiffView";

type Props = {
  set: ChangeSet;
  actingOn: string | null;
  onAct: (changeId: string, action: ChangeAction) => void;
};

const STATE_TEXT = { applied: "Written", rejected: "Rejected", undone: "Undone" } as const;

/** One request: what the model says it changed, and each file's diff with its buttons. */
export function ChangeSetCard({ set, actingOn, onAct }: Props) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border bg-elevated p-4">
      <header className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{set.request}</h3>
        {set.summary && <p className="text-sm text-fg-muted">{set.summary}</p>}
      </header>
      {set.changes.map((change) => (
        <FileChangeRow
          key={change.id}
          change={change}
          isBusy={actingOn === change.id}
          onAct={(action) => onAct(change.id, action)}
        />
      ))}
    </article>
  );
}

type RowProps = { change: FileChange; isBusy: boolean; onAct: (action: ChangeAction) => void };

function FileChangeRow({ change, isBusy, onAct }: RowProps) {
  return (
    <section className="flex flex-col gap-2" aria-label={change.path}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 truncate font-mono text-xs font-medium">{change.path}</span>
        <span className="text-xs text-success tabular-nums">+{change.added}</span>
        <span className="text-xs text-danger tabular-nums">−{change.removed}</span>
        <div className="ml-auto flex items-center gap-2">
          <ChangeButtons change={change} isBusy={isBusy} onAct={onAct} />
        </div>
      </div>
      {change.status !== "rejected" && (
        <DiffView lines={change.diff} label={`Diff of ${change.path}`} />
      )}
    </section>
  );
}

function ChangeButtons({ change, isBusy, onAct }: RowProps) {
  if (change.status === "proposed")
    return (
      <>
        <Button variant="ghost" size="sm" disabled={isBusy} onClick={() => onAct("reject")}>
          <X className="size-4" aria-hidden="true" />
          Reject
        </Button>
        <Button size="sm" disabled={isBusy} onClick={() => onAct("apply")}>
          <Check className="size-4" aria-hidden="true" />
          {isBusy ? "Writing…" : "Approve and write"}
        </Button>
      </>
    );
  return (
    <>
      <span
        className={change.status === "applied" ? "text-xs text-success" : "text-xs text-fg-subtle"}
      >
        {STATE_TEXT[change.status]}
      </span>
      {change.status === "applied" && (
        <Button variant="secondary" size="sm" disabled={isBusy} onClick={() => onAct("undo")}>
          <Undo2 className="size-4" aria-hidden="true" />
          Undo
        </Button>
      )}
    </>
  );
}

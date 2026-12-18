import { WandSparkles } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { cn } from "../../../shared/lib/cn";
import type { Finding, Severity } from "../../../shared/types/api";
import { SEVERITY_TEXT } from "../lib/severity";

const SEVERITY_CLASS: Record<Severity, string> = {
  high: "bg-danger-soft text-danger",
  medium: "bg-warning-soft text-warning",
  low: "bg-muted text-fg-muted",
};

type Props = {
  finding: Finding;
  isWaiting: boolean; // the model hasn't explained it yet
  isFixing: boolean;
  fixError: string | null;
  onFix: () => void;
  children?: React.ReactNode; // the proposed change, once asked for
};

/** One problem: where it is, what the scanner says, and the model's plain-words explanation. */
export function FindingCard({ finding, isWaiting, isFixing, fixError, onFix, children }: Props) {
  const where = finding.line ? `${finding.path} · Line ${finding.line}` : finding.path;
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-border bg-elevated p-4">
      <header className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-xs font-medium",
            SEVERITY_CLASS[finding.severity],
          )}
        >
          {SEVERITY_TEXT[finding.severity]}
        </span>
        <h3 className="min-w-0 flex-1 text-sm font-medium">{finding.title}</h3>
        {finding.can_fix && !children && (
          <Button variant="secondary" size="sm" disabled={isFixing} onClick={onFix}>
            <WandSparkles className="size-4" aria-hidden="true" />
            {isFixing ? "Writing a fix…" : "Fix this"}
          </Button>
        )}
      </header>
      <p className="font-mono text-xs text-fg-muted">
        {where} · {finding.scanner} {finding.rule}
      </p>
      <Explanation finding={finding} isWaiting={isWaiting} />
      {fixError && <p className="text-xs text-danger">{fixError}</p>}
      {children}
    </article>
  );
}

function Explanation({ finding, isWaiting }: { finding: Finding; isWaiting: boolean }) {
  if (finding.explanation)
    return <p className="text-sm leading-relaxed whitespace-pre-line">{finding.explanation}</p>;
  return (
    <>
      <p className="text-sm leading-relaxed text-fg-muted">{finding.detail}</p>
      {finding.fix_hint && <p className="text-sm text-fg-muted">{finding.fix_hint}</p>}
      {isWaiting && <p className="text-xs text-fg-subtle">Explaining in plain words…</p>}
    </>
  );
}

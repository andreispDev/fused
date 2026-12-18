import { Check } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import type { GrammarIssue } from "../../../shared/types/api";
import { sentenceWithFix } from "../lib/sentences";
import { DiffText } from "./DiffText";

/** `text` is what was checked; onApply null: read-only (a check of an AI answer). */
type Props = {
  issue: GrammarIssue;
  /** The "why" is still on its way (the fix itself is ready). */
  isExplaining?: boolean;
  text: string;
  canApply: boolean;
  onApply: (() => void) | null;
};

/** One suggestion shown in its whole sentence, why (in plain words), and Apply. */
export function IssueCard({ issue, text, canApply, onApply, isExplaining = false }: Props) {
  const sentence = sentenceWithFix(text, issue);
  return (
    <li className="flex animate-enter flex-col gap-2 rounded-xl border border-border bg-elevated p-3 shadow-xs">
      <DiffText before={sentence.before} after={sentence.after} />
      {issue.reason ? (
        <p className="animate-enter text-sm leading-relaxed text-fg-muted">{issue.reason}</p>
      ) : (
        isExplaining && <p className="text-sm text-fg-subtle">Explaining why…</p>
      )}
      {onApply && (
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={onApply} disabled={!canApply}>
            <Check className="size-3.5 text-success" aria-hidden="true" />
            Apply
          </Button>
        </div>
      )}
    </li>
  );
}

import { Check } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import type { GrammarIssue } from "../../../shared/types/api";
import { DiffText } from "./DiffText";

/** onApply null: read-only (a check of an AI answer). */
type Props = { issue: GrammarIssue; canApply: boolean; onApply: (() => void) | null };

/** One suggestion: what changes, why (in plain words), and a button to apply it. */
export function IssueCard({ issue, canApply, onApply }: Props) {
  return (
    <li className="flex animate-enter flex-col gap-2 rounded-xl border border-border bg-elevated p-3 shadow-xs">
      <DiffText before={issue.original} after={issue.suggestion} />
      {issue.reason && (
        <p className="text-[0.8125rem] leading-relaxed text-fg-muted">{issue.reason}</p>
      )}
      {onApply && (
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={onApply} disabled={!canApply}>
            <Check className="size-3.5" aria-hidden="true" />
            Apply
          </Button>
        </div>
      )}
    </li>
  );
}

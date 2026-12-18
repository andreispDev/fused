import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { cn } from "../../../shared/lib/cn";
import type { GrammarCheck } from "../../../shared/types/api";
import { useGrammarReasons } from "../hooks/useGrammarReasons";
import { applyAll, applyIssue } from "../lib/fixes";
import { CorrectedText } from "./CorrectedText";
import { IssueCard } from "./IssueCard";

type Props = {
  result: GrammarCheck;
  text: string;
  /** Null: read-only (an AI answer); otherwise how a fix changes the message box. */
  onChange: ((text: string) => void) | null;
  canApply: boolean;
  isUpdating: boolean;
  /** Extra header button (e.g. "Check again"). */
  action?: ReactNode;
  /** Shown under the suggestions, e.g. better ways to say it. */
  footer?: ReactNode;
};

/** The suggestions, with Apply on each and Apply all when there are several. */
export function IssueList({ result, text, onChange, canApply, isUpdating, action, footer }: Props) {
  const { issues, isExplaining } = useGrammarReasons(result);
  const count = issues.length;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-muted">
          {isUpdating && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
          {count} {count === 1 ? "suggestion" : "suggestions"}
        </p>
        <div className="flex gap-2">
          {action}
          {onChange && count > 1 && (
            <Button
              size="sm"
              onClick={() => onChange(applyAll(text, result.issues))}
              disabled={!canApply}
            >
              Apply all
            </Button>
          )}
        </div>
      </div>
      {onChange && count > 0 && <CorrectedText text={applyAll(text, result.issues)} />}
      <ul
        aria-label="Grammar suggestions"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4 transition-opacity",
          isUpdating && "opacity-60",
        )}
      >
        {issues.map((issue) => (
          <IssueCard
            key={`${issue.start}:${issue.original}:${issue.suggestion}`}
            issue={issue}
            isExplaining={isExplaining}
            text={text}
            canApply={canApply}
            onApply={onChange ? () => onChange(applyIssue(text, issue)) : null}
          />
        ))}
        {footer && <li className="flex flex-col pt-2">{footer}</li>}
      </ul>
    </div>
  );
}

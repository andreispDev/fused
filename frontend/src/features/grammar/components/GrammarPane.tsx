import {
  CircleAlert,
  CircleCheck,
  Languages,
  LoaderCircle,
  SpellCheck,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { cn } from "../../../shared/lib/cn";
import type { GrammarCheck } from "../../../shared/types/api";
import { useChatDraft } from "../../chat";
import { useGrammarCheck } from "../hooks/useGrammarCheck";
import { applyAll, applyIssue } from "../lib/fixes";
import { IssueCard } from "./IssueCard";

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });

function languageName(code: string | null): string {
  if (!code) return "another language";
  return LANGUAGE_NAMES.of(code) ?? code;
}

type MessageProps = { icon: LucideIcon; title: string; children?: ReactNode; tone?: string };

/** A centered state: icon, one line, and an optional hint. */
function PaneMessage({ icon: Icon, title, children, tone = "text-fg-subtle" }: MessageProps) {
  return (
    <div
      role="status"
      className="flex flex-1 animate-fade flex-col items-center justify-center gap-3 p-6 text-center"
    >
      <span className="grid size-11 place-items-center rounded-xl border border-border bg-elevated">
        <Icon className={cn("size-5", tone)} aria-hidden="true" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {children && <p className="max-w-60 text-sm leading-relaxed text-fg-muted">{children}</p>}
    </div>
  );
}

type IssuesProps = {
  result: GrammarCheck;
  canApply: boolean;
  isUpdating: boolean;
  onChange: (text: string) => void;
  text: string;
};

function IssueList({ result, canApply, isUpdating, onChange, text }: IssuesProps) {
  const count = result.issues.length;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 px-4 pb-3">
        <p className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-muted">
          {isUpdating && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
          {count} {count === 1 ? "suggestion" : "suggestions"}
        </p>
        {count > 1 && (
          <Button
            size="sm"
            onClick={() => onChange(applyAll(text, result.issues))}
            disabled={!canApply}
          >
            Apply all
          </Button>
        )}
      </div>
      <ul
        aria-label="Grammar suggestions"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4 transition-opacity",
          isUpdating && "opacity-60",
        )}
      >
        {result.issues.map((issue) => (
          <IssueCard
            key={`${issue.start}:${issue.original}:${issue.suggestion}`}
            issue={issue}
            canApply={canApply}
            onApply={() => onChange(applyIssue(text, issue))}
          />
        ))}
      </ul>
    </div>
  );
}

/** Window 2: live grammar suggestions for what the user is typing (English only). */
export function GrammarPane() {
  const { draft, setDraft } = useChatDraft();
  const check = useGrammarCheck(draft);

  switch (check.status) {
    case "idle":
      return (
        <PaneMessage icon={SpellCheck} title="Start typing">
          Grammar suggestions for English text will appear here.
        </PaneMessage>
      );
    case "off":
      return (
        <PaneMessage icon={SpellCheck} title="Grammar check is off">
          It is turned off in Settings.
        </PaneMessage>
      );
    case "checking":
      return (
        <PaneMessage icon={LoaderCircle} title="Checking…" tone="animate-spin text-fg-subtle" />
      );
    case "error":
      return (
        <PaneMessage icon={CircleAlert} title="Couldn't check grammar" tone="text-danger">
          {check.error}
        </PaneMessage>
      );
    case "not-english":
      return (
        <PaneMessage icon={Languages} title="Grammar check works for English only">
          This looks like {languageName(check.result?.language ?? null)}.
        </PaneMessage>
      );
    case "ok":
      return (
        <PaneMessage icon={CircleCheck} title="No issues ✓" tone="text-success">
          Looks good!
        </PaneMessage>
      );
    case "issues":
      return check.result ? (
        <IssueList
          result={check.result}
          canApply={check.canApply === true}
          isUpdating={check.isUpdating === true}
          onChange={setDraft}
          text={draft}
        />
      ) : null;
  }
}

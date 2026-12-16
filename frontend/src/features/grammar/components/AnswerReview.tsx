import { ArrowLeft, CircleAlert, CircleCheck, Languages, LoaderCircle } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { useAnswerReview } from "../answerReviewStore";
import { statusOf, useGrammarQuery } from "../hooks/useGrammarQuery";
import { IssueList } from "./IssueList";
import { PaneMessage } from "./PaneMessage";

/** The pane while it checks an AI answer: read-only suggestions, and a way back. */
export function AnswerReview({ answer }: { answer: string }) {
  const close = useAnswerReview((state) => state.close);
  const query = useGrammarQuery(answer, true);
  const status = statusOf(query.data, query.isError);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <p className="text-sm text-fg-muted">Checking an AI answer</p>
        <Button variant="ghost" size="sm" onClick={close}>
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          My message
        </Button>
      </div>
      {status === "checking" && (
        <PaneMessage icon={LoaderCircle} title="Checking…" tone="animate-spin text-fg-subtle">
          Long answers take a little while.
        </PaneMessage>
      )}
      {status === "issues" && query.data && (
        <IssueList
          result={query.data}
          text={answer}
          onChange={null}
          canApply={false}
          isUpdating={false}
        />
      )}
      {(status === "ok" || status === "idle") && (
        <PaneMessage icon={CircleCheck} title="No issues ✓" tone="text-success" />
      )}
      {status === "not-english" && (
        <PaneMessage icon={Languages} title="Grammar check works for English only" />
      )}
      {status === "error" && (
        <PaneMessage icon={CircleAlert} title="Couldn't check grammar" tone="text-danger">
          {query.error?.message}
        </PaneMessage>
      )}
    </div>
  );
}

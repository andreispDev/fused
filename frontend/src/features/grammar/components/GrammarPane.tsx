import { CircleAlert, CircleCheck, Languages, LoaderCircle, SpellCheck } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { useAnswerReview } from "../answerReviewStore";
import { useGrammarCheck } from "../hooks/useGrammarCheck";
import { useGrammarSource } from "../hooks/useGrammarSource";
import { AnswerReview } from "./AnswerReview";
import { IssueList } from "./IssueList";
import { PaneMessage } from "./PaneMessage";
import { Rewrites } from "./Rewrites";

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });

function languageName(code: string | null): string {
  if (!code) return "another language";
  return LANGUAGE_NAMES.of(code) ?? code;
}

const MANUAL_HINT = {
  typing: "",
  button: "Press Check to look for mistakes in your message.",
  before_send: "Press Enter to check your message. Press Enter again to send it.",
};

/** Window 2: grammar suggestions for the message box or a note (English only), or an answer. */
export function GrammarPane() {
  const { draft, setDraft, requestCheck, checkRequest } = useGrammarSource();
  const reviewedAnswer = useAnswerReview((state) => state.answer);
  const check = useGrammarCheck(draft, checkRequest);
  if (reviewedAnswer) return <AnswerReview answer={reviewedAnswer} />;

  const checkButton = (label: string) => (
    <Button variant="secondary" size="sm" onClick={() => requestCheck(draft)}>
      <SpellCheck className="size-3.5" aria-hidden="true" />
      {label}
    </Button>
  );

  // Keyed by the checked text, so a new message starts with the button again.
  const rewrites = <Rewrites key={check.result?.corrected ?? ""} draft={draft} onUse={setDraft} />;

  switch (check.status) {
    case "idle":
      return (
        <PaneMessage icon={SpellCheck} title="Start typing">
          Grammar suggestions for English text will appear here.
        </PaneMessage>
      );
    case "manual":
      return (
        <PaneMessage icon={SpellCheck} title="Ready to check" action={checkButton("Check")}>
          {MANUAL_HINT[check.mode]}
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
        <PaneMessage
          icon={CircleCheck}
          title="No issues"
          tone="text-success"
          action={
            <div className="mt-2 flex w-full max-w-80 flex-col items-center gap-3">
              {check.mode !== "typing" && check.isUpdating && checkButton("Check again")}
              {rewrites}
            </div>
          }
        >
          Looks good!
        </PaneMessage>
      );
    case "issues":
      return check.result ? (
        <IssueList
          result={check.result}
          text={draft}
          onChange={setDraft}
          canApply={check.canApply}
          isUpdating={check.isUpdating}
          action={check.mode !== "typing" && !check.canApply && checkButton("Check again")}
          footer={rewrites}
        />
      ) : null;
  }
}

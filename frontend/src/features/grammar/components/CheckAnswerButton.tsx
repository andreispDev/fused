import { SpellCheck } from "lucide-react";
import { toPlainText } from "../../../shared/lib/plainText";
import { useGrammarSettings } from "../../settings";
import { useAnswerReview } from "../answerReviewStore";

const BUTTON =
  "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-[background-color,color,scale] hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95";

/** "Check grammar" under an AI answer (only when turned on in Settings). */
export function CheckAnswerButton({ answer }: { answer: string }) {
  const settings = useGrammarSettings();
  const review = useAnswerReview((state) => state.review);
  if (!settings?.enabled || !settings.check_answers) return null;
  return (
    <button type="button" className={BUTTON} onClick={() => review(toPlainText(answer))}>
      <SpellCheck className="size-3.5" aria-hidden="true" />
      Check grammar
    </button>
  );
}

import { SpellCheck } from "lucide-react";
import { ActionButton } from "../../../shared/components/ActionButton";
import { toPlainText } from "../../../shared/lib/plainText";
import { useGrammarSettings } from "../../settings";
import { useAnswerReview } from "../answerReviewStore";

/** "Check grammar" under an AI answer (only when turned on in Settings). */
export function CheckAnswerButton({ answer }: { answer: string }) {
  const settings = useGrammarSettings();
  const review = useAnswerReview((state) => state.review);
  if (!settings?.enabled || !settings.check_answers) return null;
  return (
    <ActionButton
      icon={SpellCheck}
      label="Check grammar"
      onClick={() => review(toPlainText(answer))}
    />
  );
}

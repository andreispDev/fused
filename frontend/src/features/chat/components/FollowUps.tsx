import { CornerDownRight } from "lucide-react";
import { useFollowUps } from "../hooks/useFollowUps";

type Props = { conversationId: string; answerId: string; onAsk: (question: string) => void };

/** Three "Ask next" questions under the latest answer; a click asks one. */
export function FollowUps({ conversationId, answerId, onAsk }: Props) {
  const { questions, isLoading } = useFollowUps(conversationId, answerId);
  if (isLoading) {
    return (
      <p role="status" className="animate-fade text-xs text-fg-subtle">
        Thinking of what to ask next…
      </p>
    );
  }
  if (questions.length === 0) return null;

  return (
    <section aria-label="Ask next" className="flex animate-enter flex-col gap-2">
      <h3 className="text-xs font-medium text-fg-subtle">Ask next</h3>
      <ul className="flex flex-col items-start gap-1.5">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onAsk(question)}
              className="lift inline-flex items-start gap-2 rounded-lg border border-border px-3 py-1.5 text-left text-[0.8125rem] leading-snug text-fg-muted transition-[background-color,color,border-color,scale] hover:border-border-strong hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98]"
            >
              <CornerDownRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

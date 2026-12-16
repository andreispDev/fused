import { CornerDownRight } from "lucide-react";
import { useFollowUps } from "../hooks/useFollowUps";
import { Chip } from "../../../shared/components/Chip";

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
            <Chip className="lift" multiline icon={CornerDownRight} onClick={() => onAsk(question)}>
              {question}
            </Chip>
          </li>
        ))}
      </ul>
    </section>
  );
}

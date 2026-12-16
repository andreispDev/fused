import type { Message, Progress, Source } from "../../../shared/types/api";
import { useAutoScroll } from "../hooks/useAutoScroll";
import { MessageBubble } from "./MessageBubble";

type Props = {
  messages: Message[];
  pendingQuestion: string | null;
  answerSoFar: string;
  sources: Source[];
  progress: Progress | null;
  isStreaming: boolean;
};

/** Saved messages, then the question and answer currently streaming. */
export function MessageList({
  messages,
  pendingQuestion,
  answerSoFar,
  sources,
  progress,
  isStreaming,
}: Props) {
  const { ref, onScroll } = useAutoScroll<HTMLDivElement>(
    `${messages.length}:${pendingQuestion ?? ""}:${answerSoFar.length}:${progress?.done ?? 0}`,
  );

  return (
    <div ref={ref} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            role={message.role}
            content={message.content}
            sources={message.sources}
          />
        ))}
        {pendingQuestion && <MessageBubble role="user" content={pendingQuestion} />}
        {isStreaming && (
          <MessageBubble
            role="assistant"
            content={answerSoFar}
            sources={sources}
            progress={progress}
            isStreaming
          />
        )}
      </div>
    </div>
  );
}

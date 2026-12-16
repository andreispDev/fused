import type { Message, Progress, Source } from "../../../shared/types/api";
import { ExplainSelection } from "../../explain";
import { useAutoScroll } from "../hooks/useAutoScroll";
import { useJumpToTarget } from "../hooks/useJumpToTarget";
import { findRepeats } from "../explainedAgain";
import { messageAnchorId } from "../jumpStore";
import { AnswerActions, type AnswerOptions } from "./AnswerActions";
import { ClarifyPanel } from "./ClarifyPanel";
import { FoldedAnswer } from "./FoldedAnswer";
import { FollowUps } from "./FollowUps";
import { MessageBubble } from "./MessageBubble";
import { RepeatedQuestion } from "./RepeatedQuestion";

type Props = {
  conversationId: string | null;
  messages: Message[];
  pendingQuestion: string | null;
  answerSoFar: string;
  sources: Source[];
  progress: Progress | null;
  isStreaming: boolean;
  answerOptions: AnswerOptions;
  showSources: boolean;
  showFollowUps: boolean;
  onAsk: (question: string) => void;
};

/** The fixed reply of Document mode when the file has no answer (core/constants.py). */
const NOT_IN_DOCUMENT = "This information is not in the document.";

/** The question each answer replied to (for "Explain simpler"). */
function questionsBefore(messages: Message[]): (string | null)[] {
  let last: string | null = null;
  return messages.map((message) => {
    if (message.role === "user") last = message.content;
    return message.role === "assistant" ? last : null;
  });
}

/** Saved messages, then the question and answer currently streaming. */
export function MessageList(props: Props) {
  const { conversationId, messages, pendingQuestion, answerSoFar, progress, isStreaming } = props;
  const { ref, onScroll } = useAutoScroll<HTMLDivElement>(
    `${messages.length}:${pendingQuestion ?? ""}:${answerSoFar.length}:${progress?.done ?? 0}`,
  );
  useJumpToTarget(messages);
  const questions = questionsBefore(messages);
  const repeats = findRepeats(messages);
  const lastAnswer = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;
  const sourcesOf = (sources: Source[]) => (props.showSources ? sources : []);

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-8 lg:px-8"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        {messages.map((message, index) => {
          const anchorId = messageAnchorId(message.id);
          if (repeats.repeatedQuestions.has(index)) {
            return <RepeatedQuestion key={message.id} anchorId={anchorId} />;
          }
          const bubble = (
            <MessageBubble
              key={message.id}
              anchorId={repeats.replacedAnswers.has(index) ? undefined : anchorId}
              role={message.role}
              content={message.content}
              sources={sourcesOf(message.sources)}
              actions={
                <AnswerActions
                  answer={message.content}
                  question={questions[index] ?? null}
                  options={props.answerOptions}
                />
              }
              footer={
                message === lastAnswer &&
                !pendingQuestion && (
                  <>
                    {props.answerOptions.canClarify &&
                      questions[index] &&
                      message.content.trim() !== NOT_IN_DOCUMENT && (
                        <ClarifyPanel
                          onExplainAgain={(again) =>
                            props.answerOptions.onAskAgain(questions[index] ?? "", again)
                          }
                        />
                      )}
                    {props.showFollowUps && conversationId && (
                      <FollowUps
                        conversationId={conversationId}
                        answerId={message.id}
                        onAsk={props.onAsk}
                      />
                    )}
                  </>
                )
              }
            />
          );
          return repeats.replacedAnswers.has(index) ? (
            <FoldedAnswer key={message.id} anchorId={anchorId}>
              {bubble}
            </FoldedAnswer>
          ) : (
            bubble
          );
        })}
        {pendingQuestion && <MessageBubble role="user" content={pendingQuestion} />}
        {isStreaming && (
          <MessageBubble
            role="assistant"
            content={answerSoFar}
            sources={sourcesOf(props.sources)}
            progress={progress}
            isStreaming
          />
        )}
      </div>
      <ExplainSelection container={ref} />
    </div>
  );
}

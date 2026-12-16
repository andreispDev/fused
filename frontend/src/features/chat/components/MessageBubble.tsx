import { Markdown } from "../../../shared/components/Markdown";
import type { MessageRole, Progress, Source } from "../../../shared/types/api";
import type { ReactNode } from "react";
import { ProgressLine } from "./ProgressLine";
import { SourceList } from "./SourceList";

/** Three softly blinking dots while the first words are on their way. */
function TypingDots() {
  return (
    <p role="status" className="typing-dots flex h-7 items-center gap-1" aria-label="Thinking">
      <span className="size-1.5 rounded-full bg-fg-subtle" />
      <span className="size-1.5 rounded-full bg-fg-subtle" />
      <span className="size-1.5 rounded-full bg-fg-subtle" />
    </p>
  );
}

type Props = {
  /** DOM id, so search can scroll to this message. */
  anchorId?: string;
  role: MessageRole;
  content: string;
  sources?: Source[];
  /** Steps of a summary still being prepared (shown until the first words arrive). */
  progress?: Progress | null;
  isStreaming?: boolean;
  /** Buttons under a finished answer. */
  actions?: ReactNode;
  /** Below the actions (e.g. "Ask next"). */
  footer?: ReactNode;
};

function Waiting({ progress }: { progress: Progress | null }) {
  return progress ? <ProgressLine progress={progress} /> : <TypingDots />;
}

/** One chat message: the question in a bubble on the right, the answer as open Markdown. */
export function MessageBubble({
  anchorId,
  role,
  content,
  sources = [],
  progress = null,
  isStreaming = false,
  actions,
  footer,
}: Props) {
  if (role === "user") {
    return (
      <div
        id={anchorId}
        data-explainable
        className="ml-auto max-w-[80%] animate-enter rounded-2xl rounded-br-md bg-muted px-4 py-2.5 text-[0.9375rem] leading-relaxed whitespace-pre-wrap"
      >
        {content}
      </div>
    );
  }

  return (
    <article id={anchorId} className="flex animate-enter flex-col gap-3">
      {content ? (
        <div data-explainable>
          <Markdown text={content} />
        </div>
      ) : (
        <Waiting progress={progress} />
      )}
      {sources.length > 0 && <SourceList sources={sources} />}
      {!isStreaming && content && actions}
      {!isStreaming && footer}
    </article>
  );
}

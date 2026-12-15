import { Markdown } from "../../../shared/components/Markdown";
import type { MessageRole, Source } from "../../../shared/types/api";
import { CopyButton } from "./CopyButton";
import { SourceList } from "./SourceList";

type Props = { role: MessageRole; content: string; sources?: Source[]; isStreaming?: boolean };

/** One chat message: the question in a bubble on the right, the answer as open Markdown. */
export function MessageBubble({ role, content, sources = [], isStreaming = false }: Props) {
  if (role === "user") {
    return (
      <div className="ml-auto max-w-[80%] rounded-2xl border border-border bg-muted px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
        {content}
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-3">
      {content ? (
        <Markdown text={content} />
      ) : (
        <p className="animate-pulse text-[15px] text-fg-subtle">Thinking…</p>
      )}
      {sources.length > 0 && <SourceList sources={sources} />}
      {!isStreaming && content && (
        <div className="-ml-2 flex">
          <CopyButton text={content} />
        </div>
      )}
    </article>
  );
}

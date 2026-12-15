import { Markdown } from "../../../shared/components/Markdown";
import type { MessageRole } from "../../../shared/types/api";
import { CopyButton } from "./CopyButton";

type Props = { role: MessageRole; content: string; isStreaming?: boolean };

/** One chat message: the user's question as plain text, the answer as Markdown. */
export function MessageBubble({ role, content, isStreaming = false }: Props) {
  if (role === "user") {
    return (
      <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-[15px] text-white">
        {content}
      </div>
    );
  }

  return (
    <article className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-5 py-4 text-[15px] text-slate-800 shadow-sm">
      {content ? (
        <Markdown text={content} />
      ) : (
        <p className="animate-pulse text-slate-400">Thinking…</p>
      )}
      {!isStreaming && content && (
        <div className="mt-3 flex justify-end border-t border-slate-100 pt-2">
          <CopyButton text={content} />
        </div>
      )}
    </article>
  );
}

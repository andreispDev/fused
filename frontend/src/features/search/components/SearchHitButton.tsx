import type { SearchHit } from "../../../shared/types/api";
import { splitMatches } from "../highlight";

type Props = { hit: SearchHit; words: string[]; onOpen: (hit: SearchHit) => void };

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** One result: which chat, who wrote it, and the matching text with the words marked. */
export function SearchHitButton({ hit, words, onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={() => onOpen(hit)}
      className="flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="flex items-baseline justify-between gap-3 text-xs text-fg-subtle">
        <span className="truncate font-medium text-fg-muted">
          {hit.conversation_title || "Untitled chat"}
        </span>
        <span className="shrink-0">
          {hit.role === "user" ? "You" : "AI"} · {dateFormat.format(new Date(hit.created_at))}
        </span>
      </span>
      <span className="text-sm leading-relaxed">
        {splitMatches(hit.snippet, words).map((part, index) =>
          part.isMatch ? (
            <mark key={index} className="rounded-sm bg-warning-soft px-0.5 text-fg">
              {part.text}
            </mark>
          ) : (
            <span key={index}>{part.text}</span>
          ),
        )}
      </span>
    </button>
  );
}

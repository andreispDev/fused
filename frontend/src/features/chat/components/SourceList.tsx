import { BookOpenText, ChevronRight } from "lucide-react";
import type { Source } from "../../../shared/types/api";

type Props = { sources: Source[] };

function matchText(score: number) {
  return `${Math.round(score * 100)}% match`;
}

/** Pages in reading order, each once: "p. 1, 3, 7". */
function pageList(sources: Source[]) {
  const pages = [...new Set(sources.map((source) => source.page))].sort((a, b) => a - b);
  return `p. ${pages.join(", ")}`;
}

/** The file passages an answer came from; each one expands to show its text. */
export function SourceList({ sources }: Props) {
  return (
    <details className="disclosure group/sources rounded-xl border border-border text-sm transition-colors open:bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-fg-muted transition-colors select-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <BookOpenText className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-medium text-fg">Sources</span>
        <span className="truncate text-fg-subtle">{pageList(sources)}</span>
        <ChevronRight
          className="ml-auto size-4 shrink-0 transition-transform duration-(--duration-base) group-open/sources:rotate-90"
          aria-hidden="true"
        />
      </summary>
      <ol className="flex flex-col gap-1 border-t border-border p-2">
        {sources.map((source) => (
          <li key={source.chunk_index}>
            <details className="disclosure group/source rounded-lg">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  className="size-3.5 shrink-0 text-fg-subtle transition-transform duration-(--duration-base) group-open/source:rotate-90"
                  aria-hidden="true"
                />
                <span className="font-medium">Page {source.page}</span>
                <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-fg-subtle tabular-nums">
                  {matchText(source.score)}
                </span>
              </summary>
              <p className="mx-2 mt-1 mb-2 border-l-2 border-border-strong pl-3 text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-fg-muted">
                {source.snippet}
              </p>
            </details>
          </li>
        ))}
      </ol>
    </details>
  );
}

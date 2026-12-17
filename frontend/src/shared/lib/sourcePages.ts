import type { Source } from "../types/api";

/** True when an answer's sources come from more than one file (then each names its file). */
export function isFromManyFiles(sources: Source[]): boolean {
  return new Set(sources.map((source) => source.file_id ?? "")).size > 1;
}

function pagesOf(sources: Source[]) {
  const pages = [...new Set(sources.map((source) => source.page))].sort((a, b) => a - b);
  return `p. ${pages.join(", ")}`;
}

/** The pages an answer used, in reading order: "p. 1, 3" or "a.pdf p. 1 · b.pdf p. 2". */
export function sourcePages(sources: Source[]): string {
  if (!isFromManyFiles(sources)) return pagesOf(sources);
  const byFile = new Map<string, Source[]>();
  for (const source of sources) {
    const name = source.file_name ?? "";
    byFile.set(name, [...(byFile.get(name) ?? []), source]);
  }
  return [...byFile].map(([name, group]) => `${name} ${pagesOf(group)}`.trim()).join(" · ");
}

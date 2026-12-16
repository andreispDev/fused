import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { rewriteText } from "../api";

/** Rewrites of the message, only once asked for (they take a few seconds). */
export function useRewrites(draft: string) {
  const [asked, setAsked] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["grammar-rewrite", asked],
    queryFn: () => rewriteText(asked ?? ""),
    enabled: asked !== null && asked.trim() !== "",
    staleTime: Infinity, // the same text always gets the same versions
    retry: false,
  });
  return {
    ask: () => setAsked(draft),
    isAsked: asked !== null,
    /** The message changed since: these versions are for the old text. */
    isOutdated: asked !== null && asked !== draft,
    isLoading: query.isFetching,
    rewrites: query.data?.rewrites ?? [],
    isError: query.isError,
  };
}

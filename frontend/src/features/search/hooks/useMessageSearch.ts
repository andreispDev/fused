import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { searchMessages } from "../api";

export const MIN_QUERY_CHARS = 2; // backend: SEARCH_MIN_CHARS
const TYPING_PAUSE_MS = 250;

/** Search results for what the user typed, after a short pause in typing. */
export function useMessageSearch(query: string, conversationId: string | null) {
  const settled = useDebounce(query.trim(), TYPING_PAUSE_MS);
  const enabled = settled.length >= MIN_QUERY_CHARS;
  const search = useQuery({
    queryKey: ["search", settled, conversationId],
    queryFn: () => searchMessages(settled, conversationId),
    enabled,
    placeholderData: keepPreviousData,
  });
  return {
    words: settled.toLowerCase().split(/\s+/).filter(Boolean),
    hits: enabled ? (search.data?.hits ?? []) : [],
    hasMore: enabled && (search.data?.has_more ?? false),
    isSearching: enabled && search.isFetching,
    hasSearched: enabled && search.isSuccess,
    error: search.error?.message ?? null,
  };
}

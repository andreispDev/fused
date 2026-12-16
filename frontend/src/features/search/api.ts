import { getJson } from "../../shared/lib/http";
import type { SearchResponse } from "../../shared/types/api";

/** GET /api/search: messages with every word; only one chat when conversationId is given. */
export function searchMessages(
  query: string,
  conversationId: string | null,
): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query });
  if (conversationId) params.set("conversation_id", conversationId);
  return getJson<SearchResponse>(`/search?${params.toString()}`);
}

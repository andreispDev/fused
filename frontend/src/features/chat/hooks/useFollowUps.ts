import { skipToken, useQuery } from "@tanstack/react-query";
import { getFollowUps } from "../api";

/** "Ask next" questions for the latest answer (fetched once per answer, after it is saved). */
export function useFollowUps(conversationId: string | null, answerId: string | null) {
  const query = useQuery({
    queryKey: ["follow-ups", answerId],
    queryFn: conversationId && answerId ? () => getFollowUps(conversationId) : skipToken,
    staleTime: Infinity, // the same answer always has the same suggestions
    retry: false,
  });
  return { questions: query.data?.questions ?? [], isLoading: query.isLoading };
}

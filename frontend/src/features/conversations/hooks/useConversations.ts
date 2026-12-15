import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ApiError } from "../../../shared/lib/http";
import type { Conversation } from "../../../shared/types/api";
import { useActiveConversation } from "../activeConversationStore";
import { createConversation, deleteConversation, getConversation, listConversations } from "../api";
import { conversationKeys } from "../queryKeys";

/** All conversations for the sidebar, most recent first. */
export function useConversationList() {
  return useQuery({ queryKey: conversationKeys.list, queryFn: listConversations });
}

/** One conversation with its messages; idle when `id` is null. */
export function useConversationDetail(id: string | null) {
  const query = useQuery({
    queryKey: conversationKeys.detail(id ?? "none"),
    queryFn: id ? () => getConversation(id) : skipToken,
  });
  useCloseIfMissing(id, query.error);
  return query;
}

/** If the open chat was deleted (e.g. in another tab), fall back to a new chat. */
function useCloseIfMissing(id: string | null, error: Error | null) {
  const { activeId, setActiveId } = useActiveConversation();
  useEffect(() => {
    if (id !== null && id === activeId && isConversationMissing(error)) setActiveId(null);
  }, [id, activeId, error, setActiveId]);
}

/** True for the backend's "conversation not found" error. */
export function isConversationMissing(error: unknown): boolean {
  return error instanceof ApiError && error.code === "conversation_not_found";
}

/** Create a conversation and refresh the sidebar. */
export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createConversation(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationKeys.list }),
  });
}

/** Ask, then delete a conversation; closes it if it was open. */
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  const mutation = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_result, id) => {
      if (id === activeId) setActiveId(null);
      queryClient.removeQueries({ queryKey: conversationKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: conversationKeys.list });
    },
  });
  return (conversation: Conversation) => {
    if (window.confirm(`Delete "${conversation.title}"? This cannot be undone.`)) {
      mutation.mutate(conversation.id);
    }
  };
}

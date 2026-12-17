import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError } from "../../../shared/lib/http";
import type { Conversation, ConversationUpdate } from "../../../shared/types/api";
import { useActiveConversation } from "../activeConversationStore";
import {
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  updateConversation,
} from "../api";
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
    mutationFn: (folderId: string | null = null) => createConversation(folderId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationKeys.list }),
  });
}

type UpdateArgs = { id: string; changes: ConversationUpdate };

/** Rename, pin or move a conversation; refreshes the sidebar and the open chat's header. */
export function useUpdateConversation() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, changes }: UpdateArgs) => updateConversation(id, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
  });
  return (id: string, changes: ConversationUpdate) => mutation.mutate({ id, changes });
}

/** Ask in a modal, then delete a conversation; closes it if it was open. */
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  // The target stays set while the modal fades out, so its text doesn't change mid-animation.
  const [target, setTarget] = useState<Conversation | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_result, id) => {
      if (id === activeId) setActiveId(null);
      queryClient.removeQueries({ queryKey: conversationKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: conversationKeys.list });
    },
  });
  return {
    target,
    isOpen,
    ask: (conversation: Conversation) => {
      setTarget(conversation);
      setIsOpen(true);
    },
    cancel: () => setIsOpen(false),
    confirm: () => {
      if (target) mutation.mutate(target.id);
      setIsOpen(false);
    },
  };
}

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  conversationKeys,
  useActiveConversation,
  useConversationDetail,
} from "../../conversations";
import { detachFile, getFile } from "../api";
import { fileKeys, isFinished, STATUS_POLL_MS } from "../fileStatus";

/** The open chat's file, polled until indexing is done; and a way to remove it. */
export function useActiveFile() {
  const queryClient = useQueryClient();
  const { activeId } = useActiveConversation();
  const attached = useConversationDetail(activeId).data?.active_file ?? null;
  const live = useQuery({
    queryKey: fileKeys.detail(attached?.id ?? "none"),
    queryFn: attached ? () => getFile(attached.id) : skipToken,
    initialData: attached ?? undefined,
    refetchInterval: (query) => (isFinished(query.state.data?.status) ? false : STATUS_POLL_MS),
  });
  const detach = useMutation({
    mutationFn: () => (activeId ? detachFile(activeId) : Promise.resolve()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
  });

  return {
    file: attached ? (live.data ?? attached) : null,
    remove: () => detach.mutate(),
    isRemoving: detach.isPending,
  };
}

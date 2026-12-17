import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import {
  conversationKeys,
  useActiveConversation,
  useConversationDetail,
} from "../../conversations";
import type { ConversationDetail, FileInfo } from "../../../shared/types/api";
import { getFile, removeAllFiles, removeFile } from "../api";
import { fileKeys, isFinished, STATUS_POLL_MS } from "../fileStatus";

const NO_FILES: FileInfo[] = [];

/** The open chat's files, each polled until it is read; and ways to remove them. */
export function useChatFiles() {
  const queryClient = useQueryClient();
  const { activeId } = useActiveConversation();
  const detailKey = conversationKeys.detail(activeId ?? "none");
  const attached = useConversationDetail(activeId).data?.files ?? NO_FILES;
  const live = useQueries({
    queries: attached.map((file) => ({
      queryKey: fileKeys.detail(file.id),
      queryFn: () => getFile(file.id),
      initialData: file,
      retry: false,
      refetchInterval: (query: { state: { data?: FileInfo; status: string } }) =>
        query.state.status === "error" || isFinished(query.state.data?.status)
          ? false
          : STATUS_POLL_MS,
    })),
  });

  // Gone from the list at once; the chat reloads from the server after the delete.
  const hide = (keep: (file: FileInfo) => boolean) =>
    queryClient.setQueryData<ConversationDetail>(detailKey, (detail) =>
      detail ? { ...detail, files: detail.files.filter(keep) } : detail,
    );
  const reload = () => queryClient.invalidateQueries({ queryKey: conversationKeys.all });
  const removeOne = useMutation({
    mutationFn: (fileId: string) => (activeId ? removeFile(activeId, fileId) : Promise.resolve()),
    onMutate: (fileId) => hide((file) => file.id !== fileId),
    onSettled: reload,
  });
  const removeEvery = useMutation({
    mutationFn: () => (activeId ? removeAllFiles(activeId) : Promise.resolve()),
    onMutate: () => hide(() => false),
    onSettled: reload,
  });

  return {
    files: attached.map((file, index) => live[index]?.data ?? file),
    remove: (fileId: string) => removeOne.mutate(fileId),
    removeAll: () => removeEvery.mutate(),
  };
}

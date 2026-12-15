import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  conversationKeys,
  useActiveConversation,
  useCreateConversation,
} from "../../conversations";
import { uploadFile } from "../api";

/** Upload a file into the open chat (creating a chat first if none is open). */
export function useFileUpload() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  const { mutateAsync: createConversation } = useCreateConversation();
  const mutation = useMutation({
    mutationFn: async (file: File) => {
      const conversationId = activeId ?? (await createConversation()).id;
      setActiveId(conversationId);
      return uploadFile(conversationId, file);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
  });

  return {
    upload: (file: File) => mutation.mutate(file),
    uploadingName: mutation.isPending ? (mutation.variables?.name ?? null) : null,
    error: mutation.error?.message ?? null,
    clearError: mutation.reset,
  };
}

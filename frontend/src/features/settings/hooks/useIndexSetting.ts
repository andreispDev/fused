import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SettingsUpdate } from "../../../shared/types/api";
import { reindexFiles, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";

/** Save a setting that changes the index (chunk size, embedding model), then re-index files. */
export function useIndexSetting() {
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: async (changes: SettingsUpdate) => {
      const saved = await updateSettings(changes);
      queryClient.setQueryData(settingsKeys.settings, saved);
      return reindexFiles();
    },
    // Files go back to "indexing": refresh chats and file chips so they poll again.
    onSuccess: () => queryClient.invalidateQueries(),
  });
  return {
    save: change.mutate,
    isSaving: change.isPending,
    queued: change.data?.queued ?? null,
    error: change.error?.message ?? null,
  };
}

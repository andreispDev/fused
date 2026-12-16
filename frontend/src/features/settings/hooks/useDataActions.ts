import { useMutation, useQueryClient } from "@tanstack/react-query";
import { downloadText } from "../../../shared/lib/download";
import type { SettingsUpdate, UserSettings } from "../../../shared/types/api";
import { deleteAllConversations, deleteAllFiles, getSettings, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";

const SETTINGS_FILE = "train-of-thoughts-settings.json";

async function importSettingsFile(file: File): Promise<UserSettings> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("That file is not a settings file (it isn't valid JSON).");
  }
  return updateSettings(parsed as SettingsUpdate); // the backend validates every value
}

/** Settings → Data & Privacy: delete everything, and move settings in and out as a file. */
export function useDataActions() {
  const queryClient = useQueryClient();
  const refreshAll = () => queryClient.invalidateQueries();
  const clearChats = useMutation({ mutationFn: deleteAllConversations, onSuccess: refreshAll });
  const clearFiles = useMutation({ mutationFn: deleteAllFiles, onSuccess: refreshAll });
  const importing = useMutation({
    mutationFn: importSettingsFile,
    onSuccess: (saved) => queryClient.setQueryData(settingsKeys.settings, saved),
  });

  return {
    clearChats,
    clearFiles,
    importing,
    exportSettings: async () => {
      const settings = await getSettings();
      downloadText(SETTINGS_FILE, JSON.stringify(settings, null, 2), "application/json");
    },
  };
}

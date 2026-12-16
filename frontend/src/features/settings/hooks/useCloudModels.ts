import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCloudKey, removeCloudKey, saveCloudKey, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";
import { useSettings } from "./useSettings";

/** The "Allow Claude models" switch and the saved Anthropic key (only its last characters). */
export function useCloudModels() {
  const queryClient = useQueryClient();
  const { settings } = useSettings();
  const key = useQuery({ queryKey: settingsKeys.cloudKey, queryFn: getCloudKey });
  // A new key or switch changes which Claude models can be listed.
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: settingsKeys.cloudKey });
    void queryClient.invalidateQueries({ queryKey: settingsKeys.models });
  };
  const save = useMutation({ mutationFn: saveCloudKey, onSuccess: refresh });
  const remove = useMutation({ mutationFn: removeCloudKey, onSuccess: refresh });
  const toggle = useMutation({
    mutationFn: (cloud_models: boolean) => updateSettings({ model: { cloud_models } }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsKeys.settings, saved);
      refresh();
    },
  });

  return {
    enabled: settings?.model.cloud_models ?? false,
    setEnabled: toggle.mutate,
    keyEnding: key.data?.saved ? key.data.ending : null,
    saveKey: save.mutate,
    removeKey: () => remove.mutate(),
    isSaving: save.isPending || remove.isPending,
    error: save.error?.message ?? remove.error?.message ?? toggle.error?.message ?? null,
  };
}

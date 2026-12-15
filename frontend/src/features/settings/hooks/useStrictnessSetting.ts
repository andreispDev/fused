import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";
import { roundThreshold } from "../strictness";

/** Document mode's relevance threshold, and a way to change it. */
export function useStrictnessSetting() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: settingsKeys.settings, queryFn: getSettings });
  const update = useMutation({
    mutationFn: (threshold: number) =>
      updateSettings({ document: { threshold: roundThreshold(threshold) } }),
    onSuccess: (saved) => queryClient.setQueryData(settingsKeys.settings, saved),
  });

  return {
    threshold: settings.data?.document.threshold ?? null,
    saveError: update.error?.message ?? null,
    setThreshold: update.mutate,
  };
}

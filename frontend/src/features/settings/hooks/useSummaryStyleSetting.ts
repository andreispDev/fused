import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SummaryStyle } from "../../../shared/types/api";
import { getSettings, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";

/** How "Summarize" writes a summary, and a way to change it. */
export function useSummaryStyleSetting() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: settingsKeys.settings, queryFn: getSettings });
  const update = useMutation({
    mutationFn: (summary_style: SummaryStyle) => updateSettings({ document: { summary_style } }),
    onSuccess: (saved) => queryClient.setQueryData(settingsKeys.settings, saved),
  });

  return {
    style: settings.data?.document.summary_style ?? null,
    saveError: update.error?.message ?? null,
    setStyle: update.mutate,
  };
}

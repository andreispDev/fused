import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SettingsUpdate, UserSettings } from "../../../shared/types/api";
import { getSettings, updateSettings } from "../api";
import { settingsKeys } from "../queryKeys";

/** A save function for one settings group: save({ quiz: false }). */
export type GroupSaver<G extends keyof UserSettings> = (changes: Partial<UserSettings[G]>) => void;

/** All settings (null while loading), and a way to save any part of them. */
export function useSettings() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: settingsKeys.settings, queryFn: getSettings });
  const update = useMutation({
    mutationFn: updateSettings,
    onSuccess: (saved) => queryClient.setQueryData(settingsKeys.settings, saved),
  });
  const save = (changes: SettingsUpdate) => update.mutate(changes);

  return {
    settings: query.data ?? null,
    loadError: query.error?.message ?? null,
    saveError: update.error?.message ?? null,
    save,
    /** save() for one group, so tabs can write saveGroup("learning")({ quiz: false }). */
    saveGroup:
      <G extends keyof UserSettings>(group: G): GroupSaver<G> =>
      (changes) =>
        save({ [group]: changes }),
  };
}

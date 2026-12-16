import { useQuery } from "@tanstack/react-query";
import { getSettings } from "../api";
import { settingsKeys } from "../queryKeys";

/** The grammar pane settings (null while loading). */
export function useGrammarSettings() {
  const settings = useQuery({ queryKey: settingsKeys.settings, queryFn: getSettings });
  return settings.data?.grammar ?? null;
}

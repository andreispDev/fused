import { useSettings } from "./useSettings";

/** The grammar pane settings (null while loading). */
export function useGrammarSettings() {
  return useSettings().settings?.grammar ?? null;
}

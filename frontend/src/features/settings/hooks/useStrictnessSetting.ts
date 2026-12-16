import { roundThreshold } from "../strictness";
import { useSettings } from "./useSettings";

/** Document mode's relevance threshold, and a way to change it. */
export function useStrictnessSetting() {
  const { settings, saveError, saveGroup } = useSettings();
  const saveDocument = saveGroup("document");
  return {
    threshold: settings?.document.threshold ?? null,
    saveError,
    setThreshold: (threshold: number) => saveDocument({ threshold: roundThreshold(threshold) }),
  };
}

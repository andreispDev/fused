import { useSettings } from "../../settings";

/** The settings that change how answers are shown (defaults while settings load). */
export function useAnswerSettings() {
  const settings = useSettings().settings;
  return {
    canSimplify: settings?.learning.explain_simpler ?? false,
    showFollowUps: settings?.learning.follow_ups ?? false,
    showSources: settings?.document.show_sources ?? true,
    canListen: settings?.appearance.read_aloud ?? false,
    isLive: settings?.model.stream ?? true,
  };
}

import { create } from "zustand";

// Window split: sidebar 30%, chat 40%, grammar 30%. The sidebar takes its 30% first, so the
// chat is 40 / 70 of the remaining room (about 57%) and the grammar pane the rest.
export const DEFAULT_LEFT_PERCENT = 57;
export const MIN_LEFT_PERCENT = 45;
export const MAX_LEFT_PERCENT = 78;

/** Keep the chat pane between the min and max width. */
export function clampLeftPercent(percent: number): number {
  return Math.min(MAX_LEFT_PERCENT, Math.max(MIN_LEFT_PERCENT, percent));
}

type SplitPaneState = {
  leftPercent: number;
  isRightCollapsed: boolean;
  setLeftPercent: (percent: number) => void;
  toggleRight: () => void;
};

/** UI-only state for the chat/grammar split. */
export const useSplitPaneStore = create<SplitPaneState>()((set) => ({
  leftPercent: DEFAULT_LEFT_PERCENT,
  isRightCollapsed: false,
  setLeftPercent: (percent) => set({ leftPercent: clampLeftPercent(percent) }),
  toggleRight: () => set((state) => ({ isRightCollapsed: !state.isRightCollapsed })),
}));

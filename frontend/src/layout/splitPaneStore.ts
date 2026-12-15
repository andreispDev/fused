import { create } from "zustand";

export const DEFAULT_LEFT_PERCENT = 65;
export const MIN_LEFT_PERCENT = 40;
export const MAX_LEFT_PERCENT = 80;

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

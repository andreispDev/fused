import { create } from "zustand";

// The chat gets most of the room; the grammar pane starts at about 38% so its cards breathe.
export const DEFAULT_LEFT_PERCENT = 62;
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

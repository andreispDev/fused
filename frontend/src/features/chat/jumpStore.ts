import { create } from "zustand";

type JumpState = {
  /** A message to scroll to once its chat is shown (from search). */
  target: string | null;
  jumpTo: (messageId: string) => void;
  clear: () => void;
};

/** UI state: "scroll to this message", set by search and done by the message list. */
export const useJumpToMessage = create<JumpState>()((set) => ({
  target: null,
  jumpTo: (target) => set({ target }),
  clear: () => set({ target: null }),
}));

/** The DOM id of a message, so it can be scrolled to. */
export function messageAnchorId(messageId: string): string {
  return `message-${messageId}`;
}

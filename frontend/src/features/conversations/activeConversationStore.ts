import { create } from "zustand";

type ActiveConversationState = {
  /** The open conversation, or null for a new (not yet saved) chat. */
  activeId: string | null;
  setActiveId: (id: string | null) => void;
};

/** UI state: which conversation is open. */
export const useActiveConversation = create<ActiveConversationState>()((set) => ({
  activeId: null,
  setActiveId: (activeId) => set({ activeId }),
}));

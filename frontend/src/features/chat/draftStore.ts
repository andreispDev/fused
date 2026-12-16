import { create } from "zustand";

type DraftState = {
  draft: string;
  setDraft: (draft: string) => void;
};

/** The text in the message box, shared so the grammar pane can read and fix it. */
export const useChatDraft = create<DraftState>()((set) => ({
  draft: "",
  setDraft: (draft) => set({ draft }),
}));

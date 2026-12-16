import { create } from "zustand";

type DraftState = {
  draft: string;
  setDraft: (draft: string) => void;
  /** The text the user asked the grammar pane to check (Check button, or Enter "before sending"). */
  checkRequest: string | null;
  requestCheck: (text: string) => void;
};

/** The text in the message box, shared so the grammar pane can read and fix it. */
export const useChatDraft = create<DraftState>()((set) => ({
  draft: "",
  setDraft: (draft) => set({ draft }),
  checkRequest: null,
  requestCheck: (checkRequest) => set({ checkRequest }),
}));

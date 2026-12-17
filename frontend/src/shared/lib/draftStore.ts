import { create } from "zustand";

export type DraftState = {
  draft: string;
  setDraft: (draft: string) => void;
  /** The text the user asked the grammar pane to check (Check button, or Enter "before sending"). */
  checkRequest: string | null;
  requestCheck: (text: string) => void;
};

/** Text being typed that the grammar pane reads and fixes (the message box, a note). */
export function createDraftStore() {
  return create<DraftState>()((set) => ({
    draft: "",
    setDraft: (draft) => set({ draft }),
    checkRequest: null,
    requestCheck: (checkRequest) => set({ checkRequest }),
  }));
}

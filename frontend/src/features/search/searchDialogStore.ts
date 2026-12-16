import { create } from "zustand";

type SearchDialogState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

/** UI state: is the search dialog open? */
export const useSearchDialog = create<SearchDialogState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));

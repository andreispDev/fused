import { create } from "zustand";

type SettingsDialogState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

/** UI state: is the Settings dialog open? */
export const useSettingsDialog = create<SettingsDialogState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));

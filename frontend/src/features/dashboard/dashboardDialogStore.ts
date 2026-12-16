import { create } from "zustand";

type DashboardDialogState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

/** UI state: is the Dashboard open? */
export const useDashboardDialog = create<DashboardDialogState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));

import { create } from "zustand";

type DrawerState = { isOpen: boolean; setOpen: (isOpen: boolean) => void };

/** Narrow screens: whether the conversation list is open over the chat. */
export const useSidebarDrawer = create<DrawerState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => set({ isOpen }),
}));

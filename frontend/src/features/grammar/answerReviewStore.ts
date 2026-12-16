import { create } from "zustand";

type ReviewState = {
  /** An AI answer (as plain text) the pane is checking instead of the message box. */
  answer: string | null;
  review: (answer: string) => void;
  close: () => void;
};

/** Settings → Grammar → "Also check AI answers": which answer is being checked. */
export const useAnswerReview = create<ReviewState>()((set) => ({
  answer: null,
  review: (answer) => set({ answer }),
  close: () => set({ answer: null }),
}));

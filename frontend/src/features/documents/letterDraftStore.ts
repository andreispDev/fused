import { createDraftStore } from "../../shared/lib/draftStore";

/** The open letter as plain text, shared so the grammar pane can read and fix it. */
export const useLetterDraft = createDraftStore();

import { createDraftStore } from "../../shared/lib/draftStore";

/** The text of the open note, shared so the grammar pane can read and fix it. */
export const useNoteDraft = createDraftStore();

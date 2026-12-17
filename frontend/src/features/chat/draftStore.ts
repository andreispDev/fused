import { createDraftStore } from "../../shared/lib/draftStore";

/** The text in the message box, shared so the grammar pane can read and fix it. */
export const useChatDraft = createDraftStore();

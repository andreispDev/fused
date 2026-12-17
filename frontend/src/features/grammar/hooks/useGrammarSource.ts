import type { DraftState } from "../../../shared/lib/draftStore";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { useChatDraft } from "../../chat";
import { useLetterDraft } from "../../documents";
import { useNoteDraft } from "../../planner";

/** The text the pane checks and fixes: the open note or letter, else the message box. */
export function useGrammarSource(): DraftState {
  const kind = useWorkspace((state) => state.workspace.kind);
  const chat = useChatDraft();
  const note = useNoteDraft();
  const letter = useLetterDraft();
  if (kind === "project") return note;
  if (kind === "documents") return letter;
  return chat;
}

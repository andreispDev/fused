import type { DraftState } from "../../../shared/lib/draftStore";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { useChatDraft } from "../../chat";
import { useNoteDraft } from "../../planner";

/** The text the pane checks and fixes: the open note in a project view, else the message box. */
export function useGrammarSource(): DraftState {
  const isProject = useWorkspace((state) => state.workspace.kind === "project");
  const chat = useChatDraft();
  const note = useNoteDraft();
  return isProject ? note : chat;
}

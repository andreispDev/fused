import { create } from "zustand";

/** What the middle column shows: the chat, Today, Documents, or a project's notes and tasks. */
export type Workspace =
  | { kind: "chat" }
  | { kind: "today" }
  | { kind: "documents" }
  | { kind: "project"; projectId: string };

type WorkspaceState = { workspace: Workspace; show: (workspace: Workspace) => void };

/** UI state: which view is open in the middle column (the grammar pane follows it). */
export const useWorkspace = create<WorkspaceState>()((set) => ({
  workspace: { kind: "chat" },
  show: (workspace) => set({ workspace }),
}));

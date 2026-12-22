// Moves the running app to one of the screens the website offers beside the demo.
import { useChatDraft } from "@/features/chat/draftStore";
import { useActiveConversation } from "@/features/conversations";
import { useWorkspace, type Workspace } from "@/shared/lib/workspaceStore";
import { GRAMMAR_SAMPLE } from "./data/grammar";
import { CHAT, PROJECT } from "./data/projects";
import type { SceneId } from "./types";

type Scene = {
  workspace?: Workspace;
  chatId?: string | null;
  draft?: string;
  tabs?: string[];
};

const SCENES: Record<SceneId, Scene> = {
  lesson: { chatId: CHAT.interest },
  files: { chatId: CHAT.handbook },
  grammar: { chatId: null, draft: GRAMMAR_SAMPLE, tabs: ["Grammar Checker"] },
  today: { workspace: { kind: "today" } },
  code: {
    workspace: { kind: "project", projectId: PROJECT.shop },
    tabs: ["Folder", "Problems"],
  },
};

const TAB_TRIES = 40;
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Opens a tab by its name once it is on screen (some appear only after their data loads). */
async function openTab(name: string) {
  for (let i = 0; i < TAB_TRIES; i++) {
    const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
    const tab = tabs.find((el) => el.textContent?.trim().startsWith(name));
    if (tab) {
      tab.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, button: 0 }),
      ); // Radix tabs
      tab.click();
      return;
    }
    await frame();
  }
}

export async function showScene(id: SceneId) {
  const {
    workspace = { kind: "chat" },
    chatId = null,
    draft = "",
    tabs = [],
  } = SCENES[id];
  useActiveConversation.setState({ activeId: chatId });
  useChatDraft.setState({ draft });
  useWorkspace.setState({ workspace });
  await frame();
  for (const tab of tabs) await openTab(tab);
}

export const isSceneId = (value: unknown): value is SceneId =>
  typeof value === "string" && value in SCENES;

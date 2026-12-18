import { Menu } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { ChatWindow } from "../features/chat";
import {
  ExportButtons,
  Sidebar,
  useActiveConversation,
  useFolderList,
} from "../features/conversations";
import { DashboardButton, DashboardDialog } from "../features/dashboard";
import { DocumentsButton, DocumentsView, ExportAnswerButtons } from "../features/documents";
import { ModeBadge } from "../features/files";
import { CheckAnswerButton, GrammarPane } from "../features/grammar";
import { OllamaStatusBanner } from "../features/health";
import { ProjectWorkspace, ReminderAlerts, TodayButton, TodayView } from "../features/planner";
import { SearchButton, SearchDialog } from "../features/search";
import {
  ModelBadge,
  SettingsButton,
  SettingsDialog,
  useApplyAppearance,
} from "../features/settings";
import { IconButton } from "../shared/components/IconButton";
import { toolbarClass } from "../shared/lib/ui";
import { useWorkspace } from "../shared/lib/workspaceStore";
import { useMediaQuery } from "../shared/hooks/useMediaQuery";
import { PaneTabs } from "./PaneTabs";
import { useSidebarDrawer } from "./sidebarDrawerStore";
import { SplitPane } from "./SplitPane";
import { StackedPanes } from "./StackedPanes";

// Below these widths the sidebar becomes a drawer and the grammar pane a tab.
const SIDEBAR_FITS = "(min-width: 48rem)";
const PANES_FIT = "(min-width: 60rem)";

function ChatColumn({ menu }: { menu: ReactNode }) {
  return (
    <>
      <div className={toolbarClass}>
        {menu}
        <ModelBadge />
        <ModeBadge />
        <div className="-mr-1.5 ml-auto flex items-center gap-0.5">
          <SearchButton />
          <ExportButtons />
        </div>
      </div>
      <ChatWindow
        answerExtra={(answer) => (
          <>
            <CheckAnswerButton answer={answer} />
            <ExportAnswerButtons answer={answer} />
          </>
        )}
      />
    </>
  );
}

/** The middle column: the chat, Today, Documents, or a project's notes and tasks. */
function MiddleColumn({ menu }: { menu: ReactNode }) {
  const workspace = useWorkspace((state) => state.workspace);
  const { data: folders = [] } = useFolderList();
  const nameOf = (id: string) => folders.find((folder) => folder.id === id)?.name ?? "Project";
  if (workspace.kind === "today") return <TodayView projectName={nameOf} menu={menu} />;
  if (workspace.kind === "documents") return <DocumentsView menu={menu} />;
  if (workspace.kind === "project" && folders.some((f) => f.id === workspace.projectId))
    return (
      <ProjectWorkspace
        key={workspace.projectId}
        projectId={workspace.projectId}
        name={nameOf(workspace.projectId)}
        menu={menu}
      />
    );
  return <ChatColumn menu={menu} />;
}

/** The conversation list: a column on wide screens, a drawer over the chat on narrow ones. */
const sidebarFooter = (
  <>
    <TodayButton />
    <DocumentsButton />
    <DashboardButton />
    <SettingsButton />
  </>
);

function SidebarSlot({ fits }: { fits: boolean }) {
  const { isOpen, setOpen } = useSidebarDrawer();
  const { activeId } = useActiveConversation();
  useEffect(() => setOpen(false), [activeId, setOpen]); // picking a chat closes the drawer

  if (fits) return <Sidebar footer={sidebarFooter} />;
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-40 flex animate-fade">
      <div className="flex h-full shadow-2xl *:w-[min(18rem,85vw)]">
        <Sidebar footer={sidebarFooter} />
      </div>
      <button
        type="button"
        aria-label="Close the conversation list"
        className="flex-1 bg-black/40"
        onClick={() => setOpen(false)}
      />
    </div>
  );
}

/** Page frame: history sidebar, Ollama status, and the chat and grammar windows. */
export function AppShell() {
  const position = useApplyAppearance();
  const sidebarFits = useMediaQuery(SIDEBAR_FITS);
  const panesFit = useMediaQuery(PANES_FIT);
  const setDrawerOpen = useSidebarDrawer((state) => state.setOpen);
  const menu = !sidebarFits && (
    <IconButton
      icon={Menu}
      label="Conversations"
      onClick={() => setDrawerOpen(true)}
      className="-ml-1.5"
    />
  );
  const chat = <MiddleColumn menu={menu} />;

  let windows: ReactNode = chat;
  if (position !== "hidden" && !panesFit)
    windows = <PaneTabs chat={chat} grammar={<GrammarPane />} />;
  else if (position === "bottom")
    windows = <StackedPanes top={chat} bottom={<GrammarPane />} bottomLabel="Grammar Checker" />;
  else if (position === "right")
    windows = <SplitPane left={chat} right={<GrammarPane />} rightLabel="Grammar Checker" />;

  return (
    <div className="flex h-full bg-bg text-fg">
      <SidebarSlot fits={sidebarFits} />
      <main className="flex min-w-0 flex-1 flex-col">
        <OllamaStatusBanner />
        <div className="min-h-0 flex-1">{windows}</div>
      </main>
      <SettingsDialog />
      <DashboardDialog />
      <SearchDialog />
      <ReminderAlerts />
    </div>
  );
}

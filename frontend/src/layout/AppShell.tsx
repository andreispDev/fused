import { ChatWindow } from "../features/chat";
import { Sidebar } from "../features/conversations";
import { ModeBadge } from "../features/files";
import { GrammarPane } from "../features/grammar";
import { OllamaStatusBanner } from "../features/health";
import { ModelBadge, SettingsButton, SettingsDialog } from "../features/settings";
import { SplitPane } from "./SplitPane";

function ChatColumn() {
  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-2 px-3">
        <ModelBadge />
        <ModeBadge />
      </div>
      <ChatWindow />
    </>
  );
}

/** Page frame: history sidebar, Ollama status, and the two windows side by side. */
export function AppShell() {
  return (
    <div className="flex h-full bg-bg text-fg">
      <Sidebar footer={<SettingsButton />} />
      <main className="flex min-w-0 flex-1 flex-col">
        <OllamaStatusBanner />
        <div className="min-h-0 flex-1">
          <SplitPane left={<ChatColumn />} right={<GrammarPane />} rightLabel="Grammar" />
        </div>
      </main>
      <SettingsDialog />
    </div>
  );
}

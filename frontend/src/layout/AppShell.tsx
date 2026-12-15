import { ChatWindow } from "../features/chat";
import { Sidebar } from "../features/conversations";
import { GrammarPane } from "../features/grammar";
import { OllamaStatusBanner } from "../features/health";
import { SettingsButton, SettingsDialog } from "../features/settings";
import { SplitPane } from "./SplitPane";

/** Page frame: header, Ollama status, history sidebar, and the two windows side by side. */
export function AppShell() {
  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900">
      <header className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-1.5">
        <span aria-hidden="true">🚂</span>
        <h1 className="flex-1 text-base font-semibold">Train of Thoughts</h1>
        <SettingsButton />
      </header>
      <OllamaStatusBanner />
      <main className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <SplitPane left={<ChatWindow />} right={<GrammarPane />} rightLabel="Grammar" />
        </div>
      </main>
      <SettingsDialog />
    </div>
  );
}

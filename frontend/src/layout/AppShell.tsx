import { ChatWindow } from "../features/chat";
import { GrammarPane } from "../features/grammar";
import { OllamaStatusBanner } from "../features/health";
import { SplitPane } from "./SplitPane";

/** Page frame: header, Ollama status, and the two windows side by side. */
export function AppShell() {
  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900">
      <header className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <span aria-hidden="true">🚂</span>
        <h1 className="text-base font-semibold">Train of Thoughts</h1>
      </header>
      <OllamaStatusBanner />
      <main className="min-h-0 flex-1">
        <SplitPane left={<ChatWindow />} right={<GrammarPane />} rightLabel="Grammar" />
      </main>
    </div>
  );
}

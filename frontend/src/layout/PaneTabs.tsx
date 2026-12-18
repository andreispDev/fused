import { useState, type ReactNode } from "react";
import { cn } from "../shared/lib/cn";

type Pane = "chat" | "grammar";
type Props = { chat: ReactNode; grammar: ReactNode };

/** Narrow screens: Chat and Grammar as two tabs. Both stay mounted, so a streaming answer
 * keeps going while the Grammar tab is open. */
export function PaneTabs({ chat, grammar }: Props) {
  const [shown, setShown] = useState<Pane>("chat");
  const tab = (pane: Pane, label: string) => (
    <button
      type="button"
      role="tab"
      id={`pane-tab-${pane}`}
      aria-selected={shown === pane}
      tabIndex={shown === pane ? 0 : -1}
      onClick={() => setShown(pane)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          const other = pane === "chat" ? "grammar" : "chat";
          setShown(other);
          document.getElementById(`pane-tab-${other}`)?.focus();
        }
      }}
      className="tab relative flex-1 py-2.5 text-sm text-fg-muted aria-selected:text-fg"
    >
      {label}
    </button>
  );

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Windows" className="flex shrink-0 border-b border-border">
        {tab("chat", "Chat")}
        {tab("grammar", "Grammar Checker")}
      </div>
      {(["chat", "grammar"] as const).map((pane) => (
        <div
          key={pane}
          role="tabpanel"
          aria-labelledby={`pane-tab-${pane}`}
          hidden={shown !== pane}
          className={cn("min-h-0 flex-1 flex-col", shown === pane && "flex")}
        >
          {pane === "chat" ? chat : grammar}
        </div>
      ))}
    </div>
  );
}

import { FileText, LayoutTemplate, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { IconButton } from "../../../shared/components/IconButton";
import { cn } from "../../../shared/lib/cn";
import { toolbarClass } from "../../../shared/lib/ui";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { LettersPanel } from "./LettersPanel";
import { TemplatesPanel } from "./TemplatesPanel";

const VIEWS = [
  { id: "letters", label: "Letters", icon: FileText },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
] as const;

/** Letters and Word templates, in the middle column in place of the chat. */
export function DocumentsView({ menu }: { menu?: ReactNode }) {
  const [view, setView] = useState<"letters" | "templates">("letters");
  const show = useWorkspace((state) => state.show);
  return (
    <div className="flex h-full flex-col">
      <div className={toolbarClass}>
        {menu}
        <h1 className="text-sm font-semibold">Documents</h1>
        <div role="tablist" aria-label="Letters or templates" className="ml-3 flex gap-1">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-chip text-fg-muted transition-colors hover:bg-muted hover:text-fg",
                view === id && "bg-muted font-medium text-fg",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <IconButton
          icon={X}
          label="Back to the chat"
          size="sm"
          className="-mr-1.5 ml-auto"
          onClick={() => show({ kind: "chat" })}
        />
      </div>
      <div className="min-h-0 flex-1">
        {view === "letters" ? <LettersPanel /> : <TemplatesPanel />}
      </div>
    </div>
  );
}

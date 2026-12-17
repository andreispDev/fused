import { CheckSquare, FolderOpen, NotebookPen, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { IconButton } from "../../../shared/components/IconButton";
import { cn } from "../../../shared/lib/cn";
import { toolbarClass } from "../../../shared/lib/ui";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { WorkspacePanel } from "../../workspace";
import { NotesPanel } from "./NotesPanel";
import { TasksPanel } from "./TasksPanel";

type Props = { projectId: string; name: string; menu?: ReactNode };

const VIEWS = [
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "folder", label: "Folder", icon: FolderOpen },
] as const;
type View = (typeof VIEWS)[number]["id"];

/** A project's notes, tasks and folder on this computer, in the middle column. */
export function ProjectWorkspace({ projectId, name, menu }: Props) {
  const [view, setView] = useState<View>("notes");
  const show = useWorkspace((state) => state.show);
  return (
    <div className="flex h-full flex-col">
      <div className={toolbarClass}>
        {menu}
        <h1 className="truncate text-sm font-semibold">{name}</h1>
        <div role="tablist" aria-label="Notes, tasks or folder" className="ml-3 flex gap-1">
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
        {view === "notes" && <NotesPanel projectId={projectId} />}
        {view === "tasks" && <TasksPanel projectId={projectId} />}
        {view === "folder" && <WorkspacePanel projectId={projectId} />}
      </div>
    </div>
  );
}

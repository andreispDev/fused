import { CalendarCheck } from "lucide-react";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { useToday } from "../hooks/useToday";

/** Opens Today (a row in the sidebar footer), with how many tasks need attention. */
export function TodayButton() {
  const { workspace, show } = useWorkspace();
  const today = useToday().data;
  const count = today
    ? today.overdue.length + today.due_today.length + today.missed_reminders.length
    : 0;
  const isOpen = workspace.kind === "today";
  return (
    <button
      type="button"
      aria-current={isOpen}
      onClick={() => show({ kind: "today" })}
      className={cn(
        navRowClass,
        "group w-full text-fg-muted hover:bg-muted hover:text-fg",
        isOpen && "bg-muted font-medium text-fg",
      )}
    >
      <CalendarCheck className="size-4 shrink-0" aria-hidden="true" />
      Today
      {count > 0 && <span className="ml-auto text-xs text-fg-subtle">{count}</span>}
    </button>
  );
}

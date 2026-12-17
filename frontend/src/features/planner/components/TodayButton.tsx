import { CalendarCheck } from "lucide-react";
import { SidebarNavButton } from "../../../shared/components/SidebarNavButton";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { useToday } from "../hooks/useToday";

/** Opens Today (a row in the sidebar footer), with how many tasks need attention. */
export function TodayButton() {
  const { workspace, show } = useWorkspace();
  const today = useToday().data;
  const count = today
    ? today.overdue.length + today.due_today.length + today.missed_reminders.length
    : 0;
  return (
    <SidebarNavButton
      icon={CalendarCheck}
      label="Today"
      count={count}
      isActive={workspace.kind === "today"}
      onClick={() => show({ kind: "today" })}
    />
  );
}

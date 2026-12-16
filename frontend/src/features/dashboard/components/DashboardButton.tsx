import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { LayoutDashboard } from "lucide-react";
import { useDashboardDialog } from "../dashboardDialogStore";

/** Opens the Dashboard (a row in the sidebar footer). */
export function DashboardButton() {
  const open = useDashboardDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className={cn(navRowClass, "group w-full text-fg-muted hover:bg-muted hover:text-fg")}
    >
      <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
      Dashboard
    </button>
  );
}

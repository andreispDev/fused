import { LayoutDashboard } from "lucide-react";
import { useDashboardDialog } from "../dashboardDialogStore";

/** Opens the Dashboard (a row in the sidebar footer). */
export function DashboardButton() {
  const open = useDashboardDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-fg-muted transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
    >
      <LayoutDashboard className="size-4" aria-hidden="true" />
      Dashboard
    </button>
  );
}

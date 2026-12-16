import { LayoutDashboard } from "lucide-react";
import { useDashboardDialog } from "../dashboardDialogStore";

/** Opens the Dashboard (a row in the sidebar footer). */
export function DashboardButton() {
  const open = useDashboardDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className="group flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2 text-sm text-fg transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="grid size-6 place-items-center rounded-[6px] bg-tile-orange text-tile-fg transition-transform duration-200 group-hover:scale-105">
        <LayoutDashboard className="size-3.5" aria-hidden="true" />
      </span>
      Dashboard
    </button>
  );
}

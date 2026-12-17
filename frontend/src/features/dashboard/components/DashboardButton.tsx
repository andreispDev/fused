import { LayoutDashboard } from "lucide-react";
import { SidebarNavButton } from "../../../shared/components/SidebarNavButton";
import { useDashboardDialog } from "../dashboardDialogStore";

/** Opens the Dashboard (a row in the sidebar footer). */
export function DashboardButton() {
  const open = useDashboardDialog((state) => state.open);
  return <SidebarNavButton icon={LayoutDashboard} label="Dashboard" onClick={open} />;
}

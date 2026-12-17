import { Settings } from "lucide-react";
import { SidebarNavButton } from "../../../shared/components/SidebarNavButton";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog (a row in the sidebar footer). */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return <SidebarNavButton icon={Settings} label="Settings" onClick={open} />;
}

import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { Settings } from "lucide-react";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog (a row in the sidebar footer). */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className={cn(navRowClass, "group w-full text-fg-muted hover:bg-muted hover:text-fg")}
    >
      <Settings className="size-4 shrink-0" aria-hidden="true" />
      Settings
    </button>
  );
}

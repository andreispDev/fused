import { Settings } from "lucide-react";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog (a row in the sidebar footer). */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className="group flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-sm text-fg transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Settings
        className="size-4 text-fg-muted transition-colors group-hover:text-fg"
        aria-hidden="true"
      />
      Settings
    </button>
  );
}

import { Settings2 } from "lucide-react";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog (a row in the sidebar footer). */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-fg-muted transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Settings2 className="size-4" aria-hidden="true" />
      Settings
    </button>
  );
}

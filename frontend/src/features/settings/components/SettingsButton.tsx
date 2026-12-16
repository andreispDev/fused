import { Settings2 } from "lucide-react";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog (a row in the sidebar footer). */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return (
    <button
      type="button"
      onClick={open}
      className="group flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2 text-sm text-fg transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="grid size-6 place-items-center rounded-[6px] bg-tile-gray text-tile-fg transition-transform duration-200 group-hover:scale-105">
        <Settings2 className="size-3.5" aria-hidden="true" />
      </span>
      Settings
    </button>
  );
}

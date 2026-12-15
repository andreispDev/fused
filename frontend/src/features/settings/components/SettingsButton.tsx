import { Button } from "../../../shared/components/Button";
import { useSettingsDialog } from "../settingsDialogStore";

/** Opens the Settings dialog. */
export function SettingsButton() {
  const open = useSettingsDialog((state) => state.open);
  return (
    <Button variant="ghost" onClick={open} aria-label="Open settings">
      ⚙️ Settings
    </Button>
  );
}

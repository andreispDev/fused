import { Dialog } from "../../../shared/components/Dialog";
import { useSettingsDialog } from "../settingsDialogStore";
import { ModelPicker } from "./ModelPicker";

/** Settings window. Phase 1 has the model picker; Phase 6 adds the other tabs. */
export function SettingsDialog() {
  const { isOpen, close } = useSettingsDialog();
  return (
    <Dialog title="Settings" isOpen={isOpen} onClose={close}>
      <ModelPicker />
    </Dialog>
  );
}

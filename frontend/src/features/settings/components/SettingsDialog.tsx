import { Dialog } from "../../../shared/components/Dialog";
import { useSettingsDialog } from "../settingsDialogStore";
import { AppearancePicker } from "./AppearancePicker";
import { ModelPicker } from "./ModelPicker";

/** Settings window. Phase 1 has the model and theme; Phase 6 adds the other tabs. */
export function SettingsDialog() {
  const { isOpen, close } = useSettingsDialog();
  return (
    <Dialog title="Settings" isOpen={isOpen} onClose={close}>
      <div className="flex flex-col gap-6">
        <ModelPicker />
        <AppearancePicker />
      </div>
    </Dialog>
  );
}

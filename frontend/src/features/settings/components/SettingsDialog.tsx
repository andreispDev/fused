import { Dialog } from "../../../shared/components/Dialog";
import { useSettingsDialog } from "../settingsDialogStore";
import { AppearancePicker } from "./AppearancePicker";
import { ModelPicker } from "./ModelPicker";
import { StrictnessSetting } from "./StrictnessSetting";
import { SummaryStyleSetting } from "./SummaryStyleSetting";

/** Settings window. Phase 6 turns these groups into tabs. */
export function SettingsDialog() {
  const { isOpen, close } = useSettingsDialog();
  return (
    <Dialog title="Settings" isOpen={isOpen} onClose={close}>
      <div className="flex flex-col gap-6">
        <ModelPicker />
        <AppearancePicker />
        <section className="flex flex-col gap-4 border-t border-border pt-6">
          <h3 className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">
            Document mode
          </h3>
          <StrictnessSetting />
          <SummaryStyleSetting />
        </section>
      </div>
    </Dialog>
  );
}

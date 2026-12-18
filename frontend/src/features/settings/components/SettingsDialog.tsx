import {
  Cpu,
  HardDrive,
  FileText,
  GraduationCap,
  LockKeyhole,
  Contrast,
  SpellCheck,
  UserRound,
} from "lucide-react";
import { SecurityPanel } from "../../lock";
import { Dialog } from "../../../shared/components/Dialog";
import { Tabs } from "../../../shared/components/Tabs";
import { useSettings } from "../hooks/useSettings";
import { useSettingsDialog } from "../settingsDialogStore";
import { AppearanceTab } from "./tabs/AppearanceTab";
import { DataTab } from "./tabs/DataTab";
import { DocumentTab } from "./tabs/DocumentTab";
import { GrammarTab } from "./tabs/GrammarTab";
import { LearningTab } from "./tabs/LearningTab";
import { ModelTab } from "./tabs/ModelTab";
import { RolesTab } from "./tabs/RolesTab";

/** Settings window: one tab per group of section 5b. Every change saves right away. */
export function SettingsDialog() {
  const { isOpen, close } = useSettingsDialog();
  const { settings, loadError, saveError, saveGroup } = useSettings();

  return (
    <Dialog title="Settings" isOpen={isOpen} onClose={close} size="window">
      {settings === null ? (
        <p className="p-6 text-sm text-fg-subtle">{loadError ?? "Loading settings…"}</p>
      ) : (
        <>
          <Tabs
            label="Settings groups"
            orientation="vertical"
            tabs={[
              {
                id: "learning",
                icon: GraduationCap,
                label: "Learning",
                content: <LearningTab learning={settings.learning} save={saveGroup("learning")} />,
              },
              {
                id: "roles",
                icon: UserRound,
                label: "Roles",
                content: <RolesTab />,
              },
              {
                id: "document",
                icon: FileText,
                label: "Documents",
                content: <DocumentTab document={settings.document} save={saveGroup("document")} />,
              },
              {
                id: "grammar",
                icon: SpellCheck,
                label: "Grammar Checker",
                content: <GrammarTab grammar={settings.grammar} save={saveGroup("grammar")} />,
              },
              {
                id: "model",
                icon: Cpu,
                label: "Model",
                content: <ModelTab model={settings.model} save={saveGroup("model")} />,
              },
              {
                id: "appearance",
                icon: Contrast,
                label: "Appearance",
                content: (
                  <AppearanceTab appearance={settings.appearance} save={saveGroup("appearance")} />
                ),
              },
              {
                id: "security",
                icon: LockKeyhole,
                label: "Security",
                content: <SecurityPanel />,
              },
              {
                id: "data",
                icon: HardDrive,
                label: "Data & privacy",
                content: <DataTab />,
              },
            ]}
          />
          {saveError && (
            <p role="alert" className="border-t border-border px-6 py-3 text-sm text-danger">
              {saveError}
            </p>
          )}
        </>
      )}
    </Dialog>
  );
}

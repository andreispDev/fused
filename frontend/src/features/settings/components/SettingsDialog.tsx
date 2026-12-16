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

/** Settings window: one tab per group of section 5b. Every change saves right away. */
export function SettingsDialog() {
  const { isOpen, close } = useSettingsDialog();
  const { settings, loadError, saveError, saveGroup } = useSettings();

  return (
    <Dialog title="Settings" isOpen={isOpen} onClose={close} size="wide">
      {settings === null ? (
        <p className="pb-6 text-sm text-fg-subtle">{loadError ?? "Loading settings…"}</p>
      ) : (
        <>
          <Tabs
            label="Settings groups"
            tabs={[
              {
                id: "learning",
                label: "Learning",
                content: <LearningTab learning={settings.learning} save={saveGroup("learning")} />,
              },
              {
                id: "document",
                label: "Documents",
                content: <DocumentTab document={settings.document} save={saveGroup("document")} />,
              },
              {
                id: "grammar",
                label: "Grammar",
                content: <GrammarTab grammar={settings.grammar} save={saveGroup("grammar")} />,
              },
              {
                id: "model",
                label: "Model",
                content: <ModelTab model={settings.model} save={saveGroup("model")} />,
              },
              {
                id: "appearance",
                label: "Appearance",
                content: (
                  <AppearanceTab
                    appearance={settings.appearance}
                    learning={settings.learning}
                    save={saveGroup("appearance")}
                    saveLearning={saveGroup("learning")}
                  />
                ),
              },
              { id: "security", label: "Security", content: <SecurityPanel /> },
              { id: "data", label: "Data & privacy", content: <DataTab /> },
            ]}
          />
          {saveError && (
            <p role="alert" className="border-t border-border py-3 text-sm text-danger">
              {saveError}
            </p>
          )}
        </>
      )}
    </Dialog>
  );
}

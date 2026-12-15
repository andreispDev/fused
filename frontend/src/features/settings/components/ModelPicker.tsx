import { Select } from "../../../shared/components/Select";
import { useChatModelSetting } from "../hooks/useChatModelSetting";

/** Choose the Ollama chat model from the models installed on this computer. */
export function ModelPicker() {
  const { chatModel, installed, isLoading, isInstalled, loadError, saveError, setChatModel } =
    useChatModelSetting();

  if (isLoading) return <p className="text-sm text-fg-subtle">Loading models…</p>;
  if (loadError) return <p className="text-sm text-danger">{loadError}</p>;

  const hint = isInstalled ? (
    "Models come from `ollama list` on this computer."
  ) : (
    <span className="text-warning">
      Not installed. Run <code className="font-mono">ollama pull {chatModel}</code> in a terminal,
      or pick another model.
    </span>
  );

  return (
    <div className="flex flex-col gap-2">
      <Select
        label="Chat model"
        value={chatModel}
        options={installed}
        onChange={setChatModel}
        hint={hint}
      />
      {saveError && <p className="text-sm text-danger">{saveError}</p>}
    </div>
  );
}

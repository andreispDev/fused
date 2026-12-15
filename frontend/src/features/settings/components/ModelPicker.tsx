import { Select } from "../../../shared/components/Select";
import { useChatModelSetting } from "../hooks/useChatModelSetting";

/** Choose the Ollama chat model from the models installed on this computer. */
export function ModelPicker() {
  const { chatModel, installed, isLoading, isInstalled, loadError, saveError, setChatModel } =
    useChatModelSetting();

  if (isLoading) return <p className="text-sm text-slate-500">Loading models…</p>;
  if (loadError) return <p className="text-sm text-red-700">{loadError}</p>;

  const hint = isInstalled ? (
    "Models come from `ollama list` on this computer."
  ) : (
    <span className="text-amber-700">
      Not installed. Run <code>ollama pull {chatModel}</code> or pick another model.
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
      {saveError && <p className="text-sm text-red-700">{saveError}</p>}
    </div>
  );
}

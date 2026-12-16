import type { ReactNode } from "react";
import { Select } from "../../../shared/components/Select";
import { useChatModelSetting } from "../hooks/useChatModelSetting";

type Hint = { chatModel: string; isInstalled: boolean; isCloud: boolean };

function pickerHint({ chatModel, isInstalled, isCloud }: Hint): ReactNode {
  if (isCloud && isInstalled) {
    return (
      <span className="text-warning">
        Runs at Anthropic: your messages and files are sent over the internet.
      </span>
    );
  }
  if (isCloud) {
    return (
      <span className="text-warning">
        Not available. Turn on Claude models below and save a key, or pick a local model.
      </span>
    );
  }
  if (isInstalled) return "Local models come from `ollama list` on this computer.";
  return (
    <span className="text-warning">
      Not installed. Run <code className="font-mono">ollama pull {chatModel}</code> in a terminal,
      or pick another model.
    </span>
  );
}

/** Choose the chat model: a local Ollama model, or a Claude model when those are turned on. */
export function ModelPicker() {
  const {
    chatModel,
    installed,
    isLoading,
    isInstalled,
    isCloud,
    loadError,
    saveError,
    setChatModel,
  } = useChatModelSetting();

  if (isLoading) return <p className="text-sm text-fg-subtle">Loading models…</p>;
  if (loadError) return <p className="text-sm text-danger">{loadError}</p>;

  const hint = pickerHint({ chatModel, isInstalled, isCloud });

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

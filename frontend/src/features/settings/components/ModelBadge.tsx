import { ChevronDown, Cloud } from "lucide-react";
import { useChatModelSetting } from "../hooks/useChatModelSetting";
import { useSettingsDialog } from "../settingsDialogStore";

function badgeTitle(chatModel: string, isInstalled: boolean, isCloud: boolean): string {
  if (!isInstalled && isCloud) return "Claude models are off or not signed in. Open Settings.";
  if (!isInstalled) return `Not installed: run "ollama pull ${chatModel}"`;
  return isCloud ? "Runs at Anthropic, over the internet. Change model" : "Change model";
}

/** The current chat model above the chat; warns when it is not installed. Opens Settings. */
export function ModelBadge() {
  const { chatModel, isLoading, isInstalled, isCloud, loadError } = useChatModelSetting();
  const open = useSettingsDialog((state) => state.open);
  if (isLoading || loadError) return null;

  return (
    <button
      type="button"
      onClick={open}
      title={badgeTitle(chatModel, isInstalled, isCloud)}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-[background-color,scale] hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      {!isInstalled && <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />}
      {isCloud && <Cloud className="size-3.5 text-fg-subtle" aria-label="Runs online" />}
      {chatModel}
      {!isInstalled && (
        <span className="font-normal text-warning">
          · {isCloud ? "not available" : "not installed"}
        </span>
      )}
      <ChevronDown className="size-3.5 text-fg-subtle" aria-hidden="true" />
    </button>
  );
}

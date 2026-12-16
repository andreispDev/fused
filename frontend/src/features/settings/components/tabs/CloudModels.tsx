import { useState, type FormEvent } from "react";
import { Button } from "../../../../shared/components/Button";
import { Toggle } from "../../../../shared/components/Toggle";
import { useCloudModels } from "../../hooks/useCloudModels";

type Props = { cloudError: string | null };

/** Opt-in Claude models: the switch, the API key field, and why models may be missing. */
export function CloudModels({ cloudError }: Props) {
  const cloud = useCloudModels();
  const [draft, setDraft] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (draft.trim()) cloud.saveKey(draft.trim(), { onSuccess: () => setDraft("") });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
      <Toggle
        label="Allow Claude models"
        checked={cloud.enabled}
        onChange={cloud.setEnabled}
        hint="Adds Anthropic's Claude models to the chat model list. They run over the internet: your messages and files leave this computer, and Anthropic bills your account. Grammar and pictures stay local."
      />
      {cloud.enabled && (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <label htmlFor="anthropic-key" className="text-sm font-medium">
            Anthropic API key
          </label>
          <div className="flex gap-2">
            <input
              id="anthropic-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={draft}
              placeholder={cloud.keyEnding ? `Saved: …${cloud.keyEnding}` : "sk-ant-…"}
              onChange={(event) => setDraft(event.target.value)}
              className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-elevated px-3 font-mono text-sm placeholder:font-sans placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            />
            <Button type="submit" size="sm" disabled={!draft.trim() || cloud.isSaving}>
              Save
            </Button>
            {cloud.keyEnding && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={cloud.isSaving}
                onClick={cloud.removeKey}
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs leading-relaxed text-fg-subtle">
            Create a key at console.anthropic.com. It is stored on this computer (encrypted while
            the PIN lock is on) and is never shown again. Without a key, a sign-in made with{" "}
            <code className="font-mono">ant auth login</code> is used.
          </p>
          {cloud.error && <p className="text-sm text-danger">{cloud.error}</p>}
          {cloudError && <p className="text-sm text-warning">{cloudError}</p>}
        </form>
      )}
    </div>
  );
}

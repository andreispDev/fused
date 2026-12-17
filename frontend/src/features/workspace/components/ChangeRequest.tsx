import { WandSparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { fieldClass } from "../../../shared/components/TextInput";
import { cn } from "../../../shared/lib/cn";

type Props = {
  chosen: string[];
  isProposing: boolean;
  error: string | null;
  onPropose: (request: string) => Promise<unknown>;
};

/** What should change in the chosen files; the local model proposes the edits. */
export function ChangeRequest({ chosen, isProposing, error, onPropose }: Props) {
  const [request, setRequest] = useState("");
  const canAsk = chosen.length > 0 && request.trim().length > 0 && !isProposing;
  const ask = async () => {
    await onPropose(request.trim());
    setRequest("");
  };
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (canAsk) void ask().catch(() => undefined); // the error is shown below
      }}
    >
      <label htmlFor="change-request" className="text-chip font-medium">
        Ask for a change
      </label>
      <textarea
        id="change-request"
        rows={3}
        value={request}
        maxLength={2000}
        placeholder="For example: the total subtracts instead of adding. Fix it."
        onChange={(event) => setRequest(event.target.value)}
        className={cn(fieldClass, "h-auto resize-y py-2 leading-relaxed")}
      />
      <p className="text-xs text-fg-subtle">
        {chosen.length > 0
          ? `In: ${chosen.join(", ")}. `
          : "Choose up to 3 text files on the left. "}
        The local model writes the change; nothing is saved until you approve it.
      </p>
      <Button type="submit" className="self-start" disabled={!canAsk}>
        <WandSparkles className="size-4" aria-hidden="true" />
        {isProposing ? "Writing the change… (10–60 s)" : "Propose a change"}
      </Button>
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  );
}

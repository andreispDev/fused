import { LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "../../../shared/components/Button";
import { useLockActions } from "../hooks/useLock";
import { isValidPin } from "../lib/pin";
import { PinField } from "./PinField";

/** Shown instead of the app while it's locked. */
export function LockScreen() {
  const [pin, setPin] = useState("");
  const { unlock } = useLockActions();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isValidPin(pin)) unlock.mutate(pin, { onError: () => setPin("") });
  };

  return (
    <main className="grid h-full place-items-center bg-bg p-6 text-fg">
      <form onSubmit={submit} className="flex w-full max-w-xs flex-col gap-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-muted">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-lg font-semibold tracking-tight">Train of Thoughts is locked</h1>
          <p className="text-sm text-fg-muted">Enter your PIN to open your chats.</p>
        </div>
        <PinField label="PIN" value={pin} onChange={setPin} autoFocus />
        {unlock.error && (
          <p role="alert" className="text-sm text-danger">
            {unlock.error.message}
          </p>
        )}
        <Button
          type="submit"
          disabled={!isValidPin(pin) || unlock.isPending}
          className="justify-center"
        >
          {unlock.isPending ? "Unlocking…" : "Unlock"}
        </Button>
      </form>
    </main>
  );
}

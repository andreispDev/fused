import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { useLockActions, useLockStatus } from "../hooks/useLock";
import { isValidPin } from "../lib/pin";
import { PinField } from "./PinField";

/** Settings → Security: turn the PIN lock on or off, change the PIN, lock now. */
export function SecurityPanel() {
  const { data } = useLockStatus();
  if (!data) return <p className="text-sm text-fg-subtle">Loading…</p>;
  return data.enabled ? <LockOn /> : <LockOff />;
}

function LockOff() {
  const { enable } = useLockActions();
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const mismatch = again.length > 0 && again !== pin;
  return (
    <div className="flex flex-col gap-4">
      <Intro on={false} />
      <NotEncrypted />
      <PinField label="New PIN (4 to 12 digits)" value={pin} onChange={setPin} />
      <PinField label="Type it again" value={again} onChange={setAgain} />
      {mismatch && <p className="text-sm text-danger">The two PINs are not the same.</p>}
      <Feedback error={enable.error?.message} />
      <Button
        className="self-start"
        disabled={!isValidPin(pin) || pin !== again || enable.isPending}
        onClick={() => enable.mutate(pin)}
      >
        <LockKeyhole className="size-4" aria-hidden="true" />
        Turn on the lock
      </Button>
    </div>
  );
}

function LockOn() {
  const { lockNow, change, disable } = useLockActions();
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [offPin, setOffPin] = useState("");
  return (
    <div className="flex flex-col gap-6">
      <Intro on />
      <NotEncrypted />
      <Button variant="secondary" className="self-start" onClick={() => lockNow.mutate()}>
        <LockKeyhole className="size-4" aria-hidden="true" />
        Lock now
      </Button>
      <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">Change PIN</legend>
        <PinField label="Current PIN" value={oldPin} onChange={setOldPin} />
        <PinField label="New PIN" value={newPin} onChange={setNewPin} />
        <Feedback
          error={change.error?.message}
          done={change.isSuccess ? "PIN changed." : undefined}
        />
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={!isValidPin(oldPin) || !isValidPin(newPin) || change.isPending}
          onClick={() =>
            change.mutate({ oldPin, newPin }, { onSuccess: () => (setOldPin(""), setNewPin("")) })
          }
        >
          Change PIN
        </Button>
      </fieldset>
      <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">Turn off the lock</legend>
        <PinField label="PIN" value={offPin} onChange={setOffPin} />
        <Feedback error={disable.error?.message} />
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={!isValidPin(offPin) || disable.isPending}
          onClick={() => disable.mutate(offPin)}
        >
          Turn off
        </Button>
      </fieldset>
    </div>
  );
}

function Intro({ on }: { on: boolean }) {
  return (
    <div className="flex gap-3 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed text-fg-muted">
      <ShieldCheck
        className={on ? "mt-0.5 size-4 shrink-0 text-success" : "mt-0.5 size-4 shrink-0"}
        aria-hidden="true"
      />
      <p>
        {on
          ? "The lock is on. Your chat titles and messages are encrypted on this computer, and the app asks for your PIN when it starts and after 15 minutes without use."
          : "Ask for a PIN when the app opens, and encrypt your chat titles and messages with it. If you forget the PIN, the chats can't be opened: only deleted."}
      </p>
    </div>
  );
}

function NotEncrypted() {
  return (
    <p className="text-xs leading-relaxed text-fg-subtle">
      Not encrypted: imported files and their search index, folder names, and settings.
    </p>
  );
}

function Feedback({ error, done }: { error?: string; done?: string }) {
  if (!error && !done) return null;
  return (
    <p role="status" className={error ? "text-sm text-danger" : "text-sm text-fg-muted"}>
      {error ?? done}
    </p>
  );
}

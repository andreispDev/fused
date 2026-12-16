import { useId } from "react";
import { PIN_MAX } from "../lib/pin";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
};

/** A hidden, digits-only PIN box (the number pad on touch screens). */
export function PinField({ label, value, onChange, autoFocus }: Props) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        maxLength={PIN_MAX}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        className="h-10 rounded-lg border border-border bg-elevated px-3 text-base tracking-[0.3em] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      />
    </div>
  );
}

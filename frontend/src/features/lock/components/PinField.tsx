import { useId } from "react";
import { PIN_MAX } from "../lib/pin";
import { TextInput } from "../../../shared/components/TextInput";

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
      <TextInput
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        maxLength={PIN_MAX}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        size="md"
        letterSpacing="0.3em"
      />
    </div>
  );
}

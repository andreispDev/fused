import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Field } from "./Field";
import { fieldClass } from "./TextInput";

export type SelectOption = { value: string; label: string };
type Props = {
  label: string;
  value: string;
  /** Plain strings are shown as they are; give { value, label } for friendlier text. */
  options: (string | SelectOption)[];
  onChange: (value: string) => void;
  hint?: ReactNode;
};

function asOption(option: string | SelectOption): SelectOption {
  return typeof option === "string" ? { value: option, label: option } : option;
}

/** A labelled dropdown (the system's own list, which suits a desktop app and screen readers).
 *  The current value is always shown, even if it is not in `options`. */
export function Select({ label, value, options, onChange, hint }: Props) {
  const id = useId();
  const choices = options.map(asOption);
  if (!choices.some((choice) => choice.value === value)) choices.unshift(asOption(value));

  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(fieldClass, "appearance-none pr-8")}
        >
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-fg-subtle"
          aria-hidden="true"
        />
      </div>
    </Field>
  );
}

import { Field, NativeSelect } from "@chakra-ui/react";
import type { ReactNode } from "react";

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

/** A labelled dropdown. The current value is always shown, even if it is not in `options`. */
export function Select({ label, value, options, onChange, hint }: Props) {
  const choices = options.map(asOption);
  if (!choices.some((choice) => choice.value === value)) choices.unshift(asOption(value));

  return (
    <Field.Root gap={2}>
      <Field.Label fontSize="sm" fontWeight="medium">
        {label}
      </Field.Label>
      <NativeSelect.Root size="sm">
        <NativeSelect.Field value={value} onChange={(event) => onChange(event.target.value)}>
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      {hint && <div className="text-xs leading-relaxed text-fg-subtle">{hint}</div>}
    </Field.Root>
  );
}

import { useId, type ReactNode } from "react";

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
  const id = useId();
  const choices = options.map(asOption);
  if (!choices.some((choice) => choice.value === value)) choices.unshift(asOption(value));

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 rounded-[8px] bg-control px-2.5 text-sm shadow-mac transition-[background-color,box-shadow] hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
      {hint && <div className="text-xs leading-relaxed text-fg-subtle">{hint}</div>}
    </div>
  );
}

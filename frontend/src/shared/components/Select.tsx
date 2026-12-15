import { useId, type ReactNode } from "react";

type Props = {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  hint?: ReactNode;
};

/** A labelled dropdown. The current value is always shown, even if it is not in `options`. */
export function Select({ label, value, options, onChange, hint }: Props) {
  const id = useId();
  const choices = options.includes(value) ? options : [value, ...options];

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      >
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
      {hint && <div className="text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

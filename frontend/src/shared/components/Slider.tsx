import { useId, useState, type ReactNode } from "react";

type Props = {
  label: string;
  /** The saved value. Give the slider `key={value}` so outside changes reset the draft. */
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  hint?: ReactNode;
  /** Called once when the user lets go (not on every step), so settings save once. */
  onCommit: (value: number) => void;
};

/** A range slider that shows its value and reports it when the user is done. */
export function Slider({ label, value, min, max, step, format, hint, onCommit }: Props) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-sm text-fg-muted tabular-nums">
          {format(draft)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
        className="w-full accent-primary"
      />
      {hint && <p className="text-xs leading-relaxed text-fg-subtle">{hint}</p>}
    </div>
  );
}

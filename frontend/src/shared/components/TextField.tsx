import { useId, useState, type ReactNode } from "react";

type Props = {
  label: string;
  /** The saved value. Give the field `key={value}` so outside changes reset the draft. */
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  hint?: ReactNode;
};

/** A one-line text input that saves when the user leaves it or presses Enter. */
export function TextField({ label, value, onCommit, placeholder, maxLength, hint }: Props) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        value={draft}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
        className="h-9 rounded-lg border border-border bg-elevated px-3 text-sm placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      />
      {hint && <p className="text-xs leading-relaxed text-fg-subtle">{hint}</p>}
    </div>
  );
}

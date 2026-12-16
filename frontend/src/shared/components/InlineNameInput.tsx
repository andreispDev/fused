import { useState } from "react";

type Props = {
  initial: string;
  label: string;
  maxLength: number;
  onSave: (name: string) => void;
  onCancel: () => void;
};

/** A one-line text box for naming something in place: Enter or leaving it saves, Esc cancels. */
export function InlineNameInput({ initial, label, maxLength, onSave, onCancel }: Props) {
  const [value, setValue] = useState(initial);
  const finish = () => {
    const name = value.trim();
    if (name && name !== initial) onSave(name);
    else onCancel();
  };
  return (
    <input
      autoFocus
      aria-label={label}
      value={value}
      maxLength={maxLength}
      onChange={(event) => setValue(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish();
        if (event.key === "Escape") {
          event.stopPropagation(); // don't also close a drawer or dialog around it
          onCancel();
        }
      }}
      className="h-8 w-full min-w-0 rounded-md border border-ring bg-elevated px-2 text-sm text-fg outline-none"
    />
  );
}

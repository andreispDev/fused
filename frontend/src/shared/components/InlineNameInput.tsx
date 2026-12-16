import { Input } from "@chakra-ui/react";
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
    <Input
      autoFocus
      size="xs"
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
      h={8}
      fontSize="sm"
    />
  );
}

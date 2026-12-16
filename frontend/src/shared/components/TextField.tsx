import { Field, Input } from "@chakra-ui/react";
import { useState, type ReactNode } from "react";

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
  const [draft, setDraft] = useState(value);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };

  return (
    <Field.Root gap={2}>
      <Field.Label fontSize="sm" fontWeight="medium">
        {label}
      </Field.Label>
      <Input
        size="sm"
        value={draft}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
      />
      {hint && <p className="text-xs leading-relaxed text-fg-subtle">{hint}</p>}
    </Field.Root>
  );
}

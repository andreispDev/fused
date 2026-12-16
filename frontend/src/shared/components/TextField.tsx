import { useId, useState, type ReactNode } from "react";
import { Field } from "./Field";
import { TextInput } from "./TextInput";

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
    <Field label={label} htmlFor={id} hint={hint}>
      <TextInput
        id={id}
        value={draft}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
      />
    </Field>
  );
}

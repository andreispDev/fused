import { useId, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Field } from "./Field";
import { fieldClass } from "./TextInput";

type Props = {
  label: string;
  /** The saved value. Give the field `key={value}` so outside changes reset the draft. */
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  hint?: ReactNode;
  rows?: number;
};

/** A multi-line text box that saves when the user leaves it. */
export function TextArea({
  label,
  value,
  onCommit,
  placeholder,
  maxLength,
  hint,
  rows = 5,
}: Props) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <textarea
        id={id}
        value={draft}
        rows={rows}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => draft !== value && onCommit(draft)}
        className={cn(fieldClass, "h-auto resize-y py-2 leading-relaxed")}
      />
    </Field>
  );
}

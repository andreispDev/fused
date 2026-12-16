import type { ReactNode } from "react";

type Props = {
  label: string;
  /** The id of the control, so clicking the label focuses it. */
  htmlFor?: string;
  /** For controls named by aria-labelledby instead of a <label>. */
  labelId?: string;
  hint?: ReactNode;
  /** Shown at the right of the label, e.g. a slider's value. */
  aside?: ReactNode;
  children: ReactNode;
};

/** A settings field: label on top, the control, then a small hint. */
export function Field({ label, htmlFor, labelId, hint, aside, children }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label id={labelId} htmlFor={htmlFor} className="text-sm font-medium text-fg">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {hint && <div className="text-xs leading-relaxed text-fg-subtle">{hint}</div>}
    </div>
  );
}

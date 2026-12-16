import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../lib/cn";

/** The look of every one-line text box (32px, like buttons and dropdowns). */
export const fieldClass =
  "h-8 w-full min-w-0 rounded-lg border border-border bg-elevated px-2.5 text-chip text-fg shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-fg-subtle focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 disabled:opacity-50";

/** A one-line text box, for fields that lay out their own label. */
export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldClass, className)} {...props} />;
  },
);

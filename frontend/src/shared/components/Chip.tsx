import type { LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon;
  /** "solid" for the one main action on screen (e.g. Explain), else outlined. */
  tone?: "outline" | "solid";
  /** Lets a long label (a whole question) wrap onto more lines. */
  multiline?: boolean;
};

/** A small choice: starter questions, file actions, Attach, "Ask next". */
export const Chip = forwardRef<HTMLButtonElement, Props>(function Chip(
  { icon: Icon, tone = "outline", multiline = false, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-chip transition-[color,background-color,border-color,scale] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
        tone === "outline"
          ? "border border-border bg-elevated text-fg-muted shadow-xs hover:border-border-strong hover:bg-muted hover:text-fg"
          : "bg-primary font-medium text-primary-fg shadow-xs hover:bg-primary/85",
        multiline && "h-auto min-h-8 items-start py-1.5 text-left whitespace-normal",
        className,
      )}
      {...props}
    >
      {Icon && (
        <Icon className={cn("size-3.5 shrink-0", multiline && "mt-0.5")} aria-hidden="true" />
      )}
      {children}
    </button>
  );
});

import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";

type Props = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  /** For on/off actions such as Listen. */
  pressed?: boolean;
  /** Draws the label darker for a moment, e.g. "Copied". */
  highlight?: boolean;
};

/** A small text button under an answer (Copy, Explain simpler, Listen, Check grammar). */
export function ActionButton({ icon: Icon, label, onClick, pressed, highlight }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        (pressed || highlight) && "text-fg",
      )}
    >
      <Icon
        key={label}
        className={cn("size-3.5", highlight && "animate-enter text-success")}
        aria-hidden
      />
      {label}
    </button>
  );
}

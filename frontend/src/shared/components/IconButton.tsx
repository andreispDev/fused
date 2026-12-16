import type { LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

type Tone = "neutral" | "danger";
type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** A Lucide icon. */
  icon: LucideIcon;
  /** Accessible name and tooltip. */
  label: string;
  tone?: Tone;
  size?: "sm" | "md";
};

/** The one small square icon-only button of the app (close, delete, hide pane, ...). */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { icon: Icon, label, tone = "neutral", size = "md", type = "button", className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-muted data-[state=open]:text-fg",
        size === "md" ? "size-8" : "size-7",
        tone === "danger" && "hover:bg-danger-soft hover:text-danger",
        className,
      )}
      {...props}
    >
      <Icon className={size === "md" ? "size-4" : "size-3.5"} aria-hidden={true} />
    </button>
  );
});

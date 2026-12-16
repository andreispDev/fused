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

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "hover:bg-muted hover:text-fg",
  danger: "hover:bg-danger-soft hover:text-danger",
};

/** The one small square icon-only button of the app (close, delete, hide pane, ...). */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { icon: Icon, label, tone = "neutral", size = "md", className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[7px] text-fg-subtle transition-[background-color,color,scale,opacity] duration-150 active:scale-90 [&>svg]:transition-transform [&>svg]:duration-200 hover:[&>svg]:scale-110",
        "focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40",
        size === "md" ? "size-8" : "size-7",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      <Icon className={size === "md" ? "size-4" : "size-3.5"} aria-hidden={true} />
    </button>
  );
});

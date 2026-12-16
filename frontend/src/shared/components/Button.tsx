import type { ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "sm" | "icon";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:opacity-90 disabled:opacity-40",
  secondary: "border border-border bg-elevated text-fg hover:bg-muted disabled:opacity-50",
  danger: "bg-danger text-white hover:opacity-90",
  ghost: "text-fg-muted hover:bg-muted hover:text-fg",
};

const SIZE_CLASSES: Record<Size, string> = {
  md: "h-9 gap-2 px-3.5 text-sm",
  sm: "h-8 gap-1.5 px-2.5 text-[0.8125rem]",
  icon: "size-9 justify-center",
};

/** The one button style of the app. */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center rounded-lg font-medium transition-[background-color,opacity,color] active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:active:scale-100",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}

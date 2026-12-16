import { IconButton as UiIconButton } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";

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
  { icon: Icon, label, tone = "neutral", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <UiIconButton
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      variant="ghost"
      size={size === "md" ? "sm" : "xs"}
      color="fg.subtle"
      _hover={{ color: "fg", bg: tone === "danger" ? "bg.muted" : undefined }}
      {...props}
    >
      <Icon className={size === "md" ? "size-4" : "size-3.5"} aria-hidden={true} />
    </UiIconButton>
  );
});

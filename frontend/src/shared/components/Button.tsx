import { Button as UiButton } from "@chakra-ui/react";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "sm" | "icon";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

/** Our names for Saas UI's button variants (all gray: see setup/system.ts). */
const VARIANTS = {
  primary: "solid",
  secondary: "surface",
  danger: "solid",
  ghost: "ghost",
} as const;

// One height for every labelled button (32px), the same as text boxes and dropdowns.
const SIZES = { md: "sm", sm: "sm", icon: "sm" } as const;

/** The one button of the app: a Saas UI button with the app's variant names. */
export function Button({ variant = "primary", size = "md", type = "button", ...props }: Props) {
  // Outlined buttons use the same border gray as fields and cards.
  const outline =
    variant === "secondary"
      ? { borderColor: "border", _hover: { borderColor: "border.emphasized" } }
      : {};
  return (
    <UiButton
      type={type}
      variant={VARIANTS[variant]}
      size={SIZES[size]}
      colorPalette={variant === "danger" ? "error" : undefined}
      {...outline}
      {...props}
    />
  );
}

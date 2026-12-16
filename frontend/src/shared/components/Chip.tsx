import { Button, type ButtonProps } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";

type Props = Omit<ButtonProps, "variant"> & {
  icon?: LucideIcon;
  /** "solid" for the one main action on screen (e.g. Explain), else outlined. */
  tone?: "outline" | "solid";
  /** Lets a long label (a whole question) wrap onto more lines. */
  multiline?: boolean;
};

/** A small rounded choice: starter questions, file actions, Attach, "Ask next". */
export function Chip({
  icon: Icon,
  tone = "outline",
  multiline = false,
  children,
  ...props
}: Props) {
  const outline = tone === "outline";
  return (
    <Button
      type="button"
      size="sm"
      variant={outline ? "outline" : "solid"}
      fontWeight={outline ? "normal" : "medium"}
      color={outline ? "fg.muted" : undefined}
      bg={outline ? "bg.panel" : undefined}
      borderColor={outline ? "border" : undefined}
      _hover={
        outline ? { color: "fg", bg: "bg.muted", borderColor: "border.emphasized" } : undefined
      }
      gap={1.5}
      px={3}
      {...(multiline
        ? {
            h: "auto",
            minH: 8,
            py: 1.5,
            whiteSpace: "normal",
            textAlign: "left",
            alignItems: "flex-start",
          }
        : {})}
      {...props}
    >
      {Icon && (
        <Icon
          className={multiline ? "mt-0.5 size-3.5 shrink-0" : "size-3.5 shrink-0"}
          aria-hidden="true"
        />
      )}
      {children}
    </Button>
  );
}

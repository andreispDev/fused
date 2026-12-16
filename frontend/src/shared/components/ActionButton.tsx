import { Button } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";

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
  const strong = pressed || highlight;
  return (
    <Button
      variant="ghost"
      size="xs"
      h={7}
      px={2}
      gap={1.5}
      fontWeight="normal"
      color={strong ? "fg" : "fg.subtle"}
      _hover={{ color: "fg", bg: "bg.muted" }}
      onClick={onClick}
      aria-pressed={pressed}
    >
      <Icon
        key={label}
        className={highlight ? "size-3.5 animate-enter text-success" : "size-3.5"}
        aria-hidden
      />
      {label}
    </Button>
  );
}

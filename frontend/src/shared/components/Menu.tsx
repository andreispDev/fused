import { Menu as UiMenu, Portal } from "@chakra-ui/react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { IconButton } from "./IconButton";

export type MenuItem = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  tone?: "danger";
};

type Props = {
  /** Accessible name of the "more" button, e.g. "Options for Math notes". */
  label: string;
  items: MenuItem[];
  className?: string;
};

/** A "⋯" button that opens a small Saas UI action menu (keyboard, typeahead, Esc). */
export function Menu({ label, items, className }: Props) {
  return (
    <UiMenu.Root positioning={{ placement: "bottom-end" }}>
      <UiMenu.Trigger asChild>
        <IconButton icon={Ellipsis} label={label} size="sm" className={className} />
      </UiMenu.Trigger>
      <Portal>
        <UiMenu.Positioner>
          <UiMenu.Content aria-label={label} minW="11rem">
            {items.map((item) => (
              <UiMenu.Item
                key={item.label}
                value={item.label}
                onSelect={item.onSelect}
                fontWeight={item.tone === "danger" ? "semibold" : undefined}
              >
                <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
                {item.label}
              </UiMenu.Item>
            ))}
          </UiMenu.Content>
        </UiMenu.Positioner>
      </Portal>
    </UiMenu.Root>
  );
}

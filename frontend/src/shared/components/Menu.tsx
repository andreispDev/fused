import { Ellipsis, type LucideIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { ReactElement } from "react";
import { cn } from "../lib/cn";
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
  /** The button that opens it (it must forward its ref); a "⋯" button by default. */
  trigger?: ReactElement;
  align?: "start" | "end";
};

/** A "⋯" button that opens a small action menu (keyboard, typeahead, Esc). */
export function Menu({ label, items, className, trigger, align = "end" }: Props) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        {trigger ?? <IconButton icon={Ellipsis} label={label} size="sm" className={className} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          aria-label={label}
          align={align}
          sideOffset={4}
          className="popover z-50 min-w-44 rounded-lg border border-border bg-elevated p-1 shadow-window"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={item.onSelect}
              className={cn(
                "flex h-8 cursor-default items-center gap-2 rounded-md px-2 text-chip text-fg outline-none select-none data-highlighted:bg-muted",
                item.tone === "danger" && "text-danger data-highlighted:bg-danger-soft",
              )}
            >
              <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

import { Ellipsis, type LucideIcon } from "lucide-react";
import { useId } from "react";
import { createPortal } from "react-dom";
import { useAnchoredMenu } from "../hooks/useAnchoredMenu";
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
};

/** A "⋯" button that opens a small action menu. Rendered in <body> so lists don't clip it. */
export function Menu({ label, items, className }: Props) {
  const menuId = useId();
  const menu = useAnchoredMenu();
  return (
    <>
      <IconButton
        ref={menu.buttonRef}
        icon={Ellipsis}
        label={label}
        size="sm"
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        aria-controls={menu.isOpen ? menuId : undefined}
        onClick={menu.onButtonClick}
        onKeyDown={menu.onButtonKeyDown}
        className={cn(menu.isOpen && "bg-muted text-fg opacity-100", className)}
      />
      {menu.position &&
        createPortal(
          <div
            ref={menu.menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={menu.onMenuKeyDown}
            onPointerMove={menu.onMenuPointerMove}
            style={{ top: menu.position.top, left: menu.position.left }}
            className="fixed z-50 min-w-44 animate-fade rounded-xl border border-border bg-elevated p-1 shadow-xl"
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  menu.close();
                  item.onSelect();
                }}
                className={cn(
                  "flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none",
                  item.tone === "danger"
                    ? "text-danger hover:bg-danger-soft focus:bg-danger-soft focus-visible:outline-2 focus-visible:outline-ring"
                    : "text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                )}
              >
                <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

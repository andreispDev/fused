import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";
import { navRowClass } from "../lib/ui";

type Props = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  isActive?: boolean;
  /** A small number at the end of the row (e.g. tasks due). */
  count?: number;
};

/** A row in the sidebar footer (Today, Documents, Dashboard, Settings). */
export function SidebarNavButton({
  icon: Icon,
  label,
  onClick,
  isActive = false,
  count = 0,
}: Props) {
  return (
    <button
      type="button"
      aria-current={isActive}
      onClick={onClick}
      className={cn(
        navRowClass,
        "group w-full text-fg-muted hover:bg-muted hover:text-fg",
        isActive && "bg-muted font-medium text-fg",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {label}
      {count > 0 && <span className="ml-auto text-xs text-fg-subtle">{count}</span>}
    </button>
  );
}

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../../shared/lib/cn";

type Props = {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  tone?: string;
  action?: ReactNode;
};

/** A centered pane state: icon, one line, an optional hint and an optional button. */
export function PaneMessage({
  icon: Icon,
  title,
  children,
  tone = "text-fg-subtle",
  action,
}: Props) {
  return (
    <div
      role="status"
      className="flex flex-1 animate-fade flex-col items-center justify-center gap-3 p-6 text-center"
    >
      <Icon className={cn("size-6", tone)} aria-hidden="true" />
      <p className="text-sm font-medium">{title}</p>
      {children && <p className="max-w-60 text-sm leading-relaxed text-fg-muted">{children}</p>}
      {action}
    </div>
  );
}

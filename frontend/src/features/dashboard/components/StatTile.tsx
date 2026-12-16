import type { LucideIcon } from "lucide-react";
import { formatCount } from "../lib/format";

type Props = { label: string; value: number; icon: LucideIcon };

/** One headline number. */
export function StatTile({ label, value, icon: Icon }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border p-3">
      <span className="flex items-center gap-1.5 text-xs text-fg-subtle">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </span>
      <span className="text-xl font-semibold tabular-nums">{formatCount(value)}</span>
    </div>
  );
}

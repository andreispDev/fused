import { TriangleAlert } from "lucide-react";
import { cn } from "../../../shared/lib/cn";
import { loadOf, type Load } from "../lib/format";

type Props = { label: string; percent: number; detail: string };

const FILL: Record<Load, string> = {
  normal: "bg-fg-muted",
  high: "bg-warning",
  critical: "bg-danger",
};

const WORD: Record<Load, string | null> = { normal: null, high: "High", critical: "Very high" };

/** A labeled usage bar; high values also get an icon and a word, never color alone. */
export function Meter({ label, percent, detail }: Props) {
  const load = loadOf(percent);
  const word = WORD[load];
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="flex items-center gap-1.5 text-xs text-fg-muted tabular-nums">
          {word && (
            <span
              className={cn(
                "flex items-center gap-1",
                load === "critical" ? "text-danger" : "text-warning",
              )}
            >
              <TriangleAlert className="size-3" aria-hidden="true" />
              {word}
            </span>
          )}
          {detail}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%${word ? `, ${word.toLowerCase()}` : ""}`}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", FILL[load])}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
    </div>
  );
}

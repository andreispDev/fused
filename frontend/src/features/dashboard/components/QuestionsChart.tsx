import { useState } from "react";
import { cn } from "../../../shared/lib/cn";
import type { DayCount } from "../../../shared/types/api";
import { formatDay } from "../lib/format";

const CHART_HEIGHT_PX = 120;

type Props = { days: DayCount[] };

/** Questions per day as thin bars, with a tooltip per day and a table for screen readers. */
export function QuestionsChart({ days }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const shown = hovered === null ? null : days[hovered];

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-baseline justify-between text-sm">
        <span className="font-medium">Questions per day</span>
        <span className="text-xs text-fg-subtle" aria-live="polite">
          {shown ? `${formatDay(shown.day)}: ${shown.count}` : `${total} in ${days.length} days`}
        </span>
      </figcaption>
      <div
        aria-hidden="true"
        className="flex items-end gap-0.5 border-b border-border"
        style={{ height: CHART_HEIGHT_PX }}
        onPointerLeave={() => setHovered(null)}
      >
        {days.map((day, index) => (
          // The whole column is the hover target, not just the (maybe tiny) bar.
          <div
            key={day.day}
            className="flex h-full flex-1 items-end"
            onPointerEnter={() => setHovered(index)}
          >
            <div
              className={cn(
                "w-full rounded-t bg-info transition-opacity",
                hovered !== null && hovered !== index && "opacity-50",
              )}
              style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex justify-between text-[0.6875rem] text-fg-subtle">
        <span>{days[0] && formatDay(days[0].day)}</span>
        <span>Today</span>
      </div>
      <table className="sr-only">
        <caption>Questions per day</caption>
        <tbody>
          {days.map((day) => (
            <tr key={day.day}>
              <th scope="row">{formatDay(day.day)}</th>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

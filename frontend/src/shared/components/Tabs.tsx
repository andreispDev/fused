import type { LucideIcon } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../lib/cn";

export type Tab = {
  id: string;
  label: string;
  content: ReactNode;
  /** Shown in a colored tile before the label (vertical tabs, like macOS System Settings). */
  icon?: LucideIcon;
  /** The tile's color, e.g. "var(--color-tile-blue)". */
  tint?: string;
};
type Props = { label: string; tabs: Tab[]; orientation?: "horizontal" | "vertical" };

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Tabs with the ARIA tab pattern: one Tab stop, arrow keys move (and select), Home/End jump. */
export function Tabs({ label, tabs, orientation = "horizontal" }: Props) {
  const isVertical = orientation === "vertical";
  const baseId = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    setSelected(next);
    buttons.current[next]?.focus();
    buttons.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEP[event.key];
    if (step !== undefined) select(selected + step);
    else if (event.key === "Home") select(0);
    else if (event.key === "End") select(tabs.length - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div className={cn("flex min-h-0", isVertical ? "flex-1 flex-row" : "flex-col")}>
      <div
        role="tablist"
        aria-label={label}
        aria-orientation={orientation}
        onKeyDown={onKeyDown}
        className={cn(
          "tablist flex shrink-0",
          isVertical
            ? "w-52 flex-col gap-0.5 overflow-y-auto border-r border-border p-3"
            : "-mx-6 overflow-x-auto border-b border-border px-6",
        )}
      >
        {tabs.map((tab, index) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              ref={(button) => {
                buttons.current[index] = button;
              }}
              type="button"
              role="tab"
              id={`${baseId}-${tab.id}`}
              aria-selected={index === selected}
              tabIndex={index === selected ? 0 : -1}
              onClick={() => select(index)}
              className={cn(
                "relative flex-none text-sm transition-[background-color,color] duration-150",
                isVertical
                  ? "side-tab flex h-8 items-center gap-2.5 rounded-[7px] px-2 text-left text-fg hover:bg-muted aria-selected:bg-primary aria-selected:text-primary-fg"
                  : "tab px-3 py-2.5 text-fg-muted hover:text-fg aria-selected:text-fg",
              )}
            >
              {Icon && (
                <span
                  className="grid size-[1.375rem] shrink-0 place-items-center rounded-[6px] text-tile-fg shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.1)]"
                  style={{ background: tab.tint ?? "var(--color-tile-gray)" }}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
              )}
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          aria-labelledby={`${baseId}-${tab.id}`}
          hidden={index !== selected}
          className={cn("min-h-0 overflow-y-auto", isVertical && "flex-1 px-6")}
        >
          {isVertical ? (
            <div key={selected} className="animate-enter py-5">
              <h2 className="mb-4 text-lg font-semibold tracking-tight">{tab.label}</h2>
              <div className="settings-groups">{tab.content}</div>
            </div>
          ) : (
            <div className="flex animate-fade flex-col gap-6 py-6">{tab.content}</div>
          )}
        </div>
      ))}
    </div>
  );
}

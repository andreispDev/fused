import type { LucideIcon } from "lucide-react";
import { Tabs as RadixTabs } from "radix-ui";
import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

export type Tab = {
  id: string;
  label: string;
  content: ReactNode;
  /** Shown before the label. */
  icon?: LucideIcon;
};
type Props = { label: string; tabs: Tab[]; orientation?: "horizontal" | "vertical" };

const TRIGGER = {
  vertical:
    "h-8 justify-start gap-2.5 rounded-lg px-2.5 hover:bg-muted data-[state=active]:bg-muted data-[state=active]:font-medium",
  horizontal:
    "relative h-9 gap-2 px-3 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full data-[state=active]:font-medium data-[state=active]:after:bg-primary",
};

/** Tabs: arrow keys move and select (wrapping), Home/End jump. Hidden panels are unmounted. */
export function Tabs({ label, tabs, orientation = "horizontal" }: Props) {
  const [selected, setSelected] = useState(tabs[0]?.id ?? "");
  const isVertical = orientation === "vertical";

  return (
    <RadixTabs.Root
      value={selected}
      onValueChange={setSelected}
      orientation={orientation}
      className={cn("flex min-h-0", isVertical ? "flex-1 flex-row" : "flex-col")}
    >
      <RadixTabs.List
        aria-label={label}
        className={cn(
          "flex shrink-0",
          isVertical
            ? "w-52 flex-col gap-0.5 overflow-y-auto border-r border-border p-3"
            : "gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]",
        )}
      >
        {tabs.map((tab) => (
          <RadixTabs.Trigger
            key={tab.id}
            value={tab.id}
            className={cn(
              "inline-flex shrink-0 items-center text-chip whitespace-nowrap text-fg-muted transition-colors outline-none hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:text-fg",
              TRIGGER[orientation],
            )}
          >
            {tab.icon && <tab.icon className="size-4 shrink-0" aria-hidden="true" />}
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {tabs.map((tab) => (
        <RadixTabs.Content
          key={tab.id}
          value={tab.id}
          className={cn(
            "min-h-0 flex-1 animate-fade overflow-y-auto outline-none",
            isVertical ? "px-6 py-5" : "py-6",
          )}
        >
          {isVertical ? (
            <>
              <h2 className="mb-4 text-base font-semibold tracking-tight">{tab.label}</h2>
              <div className="settings-groups">{tab.content}</div>
            </>
          ) : (
            <div className="flex flex-col gap-6">{tab.content}</div>
          )}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}

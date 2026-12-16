import { Tabs as UiTabs } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export type Tab = {
  id: string;
  label: string;
  content: ReactNode;
  /** Shown before the label. */
  icon?: LucideIcon;
};
type Props = { label: string; tabs: Tab[]; orientation?: "horizontal" | "vertical" };

function TabLabel({ tab }: { tab: Tab }) {
  const Icon = tab.icon;
  return (
    <>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
      {tab.label}
    </>
  );
}

/** Saas UI tabs: arrow keys move and select (wrapping), Home/End jump. */
export function Tabs({ label, tabs, orientation = "horizontal" }: Props) {
  const [selected, setSelected] = useState(tabs[0]?.id ?? "");
  const isVertical = orientation === "vertical";
  const current = tabs.find((tab) => tab.id === selected);

  return (
    <UiTabs.Root
      value={selected}
      onValueChange={(event) => setSelected(event.value)}
      orientation={orientation}
      variant={isVertical ? "subtle" : "line"}
      // Panels mount when shown, so sliding thumbs measure real sizes (not a hidden panel's 0).
      lazyMount
      unmountOnExit
      size="sm"
      flex={isVertical ? "1" : undefined}
      minH={0}
      display="flex"
      flexDirection={isVertical ? "row" : "column"}
    >
      <UiTabs.List
        aria-label={label}
        w={isVertical ? "13rem" : undefined}
        p={isVertical ? 3 : undefined}
        gap={isVertical ? 0.5 : undefined}
        borderRightWidth={isVertical ? "1px" : undefined}
        overflowX={isVertical ? undefined : "auto"}
        overflowY={isVertical ? "auto" : undefined}
        flexShrink={0}
      >
        {tabs.map((tab) => (
          <UiTabs.Trigger
            key={tab.id}
            value={tab.id}
            justifyContent={isVertical ? "flex-start" : undefined}
            gap={2.5}
            rounded={isVertical ? "l2" : undefined}
            _selected={
              isVertical ? { bg: "colorPalette.solid", color: "colorPalette.contrast" } : undefined
            }
          >
            <TabLabel tab={tab} />
          </UiTabs.Trigger>
        ))}
      </UiTabs.List>
      {tabs.map((tab) => (
        <UiTabs.Content
          key={tab.id}
          value={tab.id}
          flex="1"
          minH={0}
          overflowY="auto"
          px={isVertical ? 6 : 0}
          py={isVertical ? 5 : 6}
          _open={{ animationName: "fade-in", animationDuration: "moderate" }}
        >
          {isVertical ? (
            <>
              <h2 className="mb-4 text-lg font-semibold tracking-tight">{current?.label}</h2>
              <div className="settings-groups">{tab.content}</div>
            </>
          ) : (
            <div className="flex flex-col gap-6">{tab.content}</div>
          )}
        </UiTabs.Content>
      ))}
    </UiTabs.Root>
  );
}

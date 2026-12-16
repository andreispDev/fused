import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { toolbarClass } from "../shared/lib/ui";
import { cn } from "../shared/lib/cn";
import { IconButton } from "../shared/components/IconButton";
import type { ReactNode } from "react";
import { MAX_LEFT_PERCENT, MIN_LEFT_PERCENT } from "./splitPaneStore";
import { useSplitPane } from "./useSplitPane";

type Props = { left: ReactNode; right: ReactNode; rightLabel: string };

/** Two panes with a draggable divider; the right pane can be hidden. */
export function SplitPane({ left, right, rightLabel }: Props) {
  const { containerRef, leftPercent, isRightCollapsed, toggleRight, startDrag, onDividerKeyDown } =
    useSplitPane();
  const leftStyle = isRightCollapsed ? undefined : { flex: `0 0 ${leftPercent}%` };

  return (
    <div ref={containerRef} className="relative flex h-full w-full">
      <section className="flex min-w-0 flex-1 flex-col" style={leftStyle}>
        {left}
      </section>

      {isRightCollapsed ? (
        <IconButton
          icon={PanelRightOpen}
          label={`Show ${rightLabel}`}
          onClick={toggleRight}
          className="absolute top-2 right-2.5 animate-fade"
        />
      ) : (
        <>
          {/* A 1px line with a wider invisible grab area. */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panes"
            aria-valuemin={MIN_LEFT_PERCENT}
            aria-valuemax={MAX_LEFT_PERCENT}
            aria-valuenow={Math.round(leftPercent)}
            tabIndex={0}
            onPointerDown={startDrag}
            onKeyDown={onDividerKeyDown}
            className="relative w-px shrink-0 cursor-col-resize bg-border transition-colors before:absolute before:inset-y-0 before:-right-1.5 before:-left-1.5 before:content-[''] hover:bg-border-strong focus-visible:bg-ring focus-visible:outline-none"
          />
          <section className="flex min-w-0 flex-1 animate-fade flex-col bg-surface">
            <div className={cn(toolbarClass, "justify-between")}>
              <h2 className="text-sm font-medium">{rightLabel}</h2>
              <IconButton
                icon={PanelRightClose}
                label={`Hide ${rightLabel}`}
                onClick={toggleRight}
                className="-mr-1.5"
              />
            </div>
            {right}
          </section>
        </>
      )}
    </div>
  );
}

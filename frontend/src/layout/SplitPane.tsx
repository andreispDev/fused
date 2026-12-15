import { PanelRightClose, PanelRightOpen } from "lucide-react";
import type { ReactNode } from "react";
import { MAX_LEFT_PERCENT, MIN_LEFT_PERCENT } from "./splitPaneStore";
import { useSplitPane } from "./useSplitPane";

type Props = { left: ReactNode; right: ReactNode; rightLabel: string };

const ICON_BUTTON =
  "rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring";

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
        <button
          type="button"
          onClick={toggleRight}
          aria-label={`Show ${rightLabel}`}
          title={`Show ${rightLabel}`}
          className={`absolute top-3 right-3 ${ICON_BUTTON}`}
        >
          <PanelRightOpen className="size-4" aria-hidden="true" />
        </button>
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
          <section className="flex min-w-0 flex-1 flex-col bg-surface">
            <div className="flex h-14 shrink-0 items-center justify-between px-4">
              <h2 className="text-sm font-medium">{rightLabel}</h2>
              <button
                type="button"
                onClick={toggleRight}
                aria-label={`Hide ${rightLabel}`}
                title={`Hide ${rightLabel}`}
                className={`-mr-1.5 ${ICON_BUTTON}`}
              >
                <PanelRightClose className="size-4" aria-hidden="true" />
              </button>
            </div>
            {right}
          </section>
        </>
      )}
    </div>
  );
}

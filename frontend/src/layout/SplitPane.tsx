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
    <div ref={containerRef} className="flex h-full w-full">
      <section className="flex min-w-0 flex-1 flex-col" style={leftStyle}>
        {left}
      </section>

      {isRightCollapsed ? (
        <button
          type="button"
          onClick={toggleRight}
          aria-label={`Show ${rightLabel}`}
          className="w-9 border-l border-slate-200 bg-white text-xs text-slate-500 [writing-mode:vertical-rl] hover:bg-slate-100"
        >
          {rightLabel} ‹
        </button>
      ) : (
        <>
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
            className="w-1.5 shrink-0 cursor-col-resize bg-slate-200 hover:bg-indigo-300 focus-visible:bg-indigo-500 focus-visible:outline-none"
          />
          <section className="flex min-w-0 flex-1 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-1.5">
              <h2 className="text-sm font-medium text-slate-600">{rightLabel}</h2>
              <button
                type="button"
                onClick={toggleRight}
                aria-label={`Hide ${rightLabel}`}
                className="rounded px-2 text-slate-500 hover:bg-slate-100"
              >
                ›
              </button>
            </div>
            {right}
          </section>
        </>
      )}
    </div>
  );
}

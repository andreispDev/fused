import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useSplitPaneStore } from "./splitPaneStore";

const KEYBOARD_STEP_PERCENT = 2;

/** Drag and keyboard handling for the split-pane divider. */
export function useSplitPane() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { leftPercent, isRightCollapsed, setLeftPercent, toggleRight } = useSplitPaneStore();

  const startDrag = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const container = containerRef.current;
      if (!container) return;
      event.preventDefault();
      document.body.style.userSelect = "none";

      const onMove = (move: globalThis.PointerEvent) => {
        const rect = container.getBoundingClientRect();
        setLeftPercent(((move.clientX - rect.left) / rect.width) * 100);
      };
      const onUp = () => {
        document.body.style.userSelect = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [setLeftPercent],
  );

  const onDividerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") setLeftPercent(leftPercent - KEYBOARD_STEP_PERCENT);
      if (event.key === "ArrowRight") setLeftPercent(leftPercent + KEYBOARD_STEP_PERCENT);
    },
    [leftPercent, setLeftPercent],
  );

  return { containerRef, leftPercent, isRightCollapsed, toggleRight, startDrag, onDividerKeyDown };
}

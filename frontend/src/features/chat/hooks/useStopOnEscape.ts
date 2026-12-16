import { useEffect } from "react";

/** Esc stops the answer from anywhere on the page, not only from the message box. */
export function useStopOnEscape(isStreaming: boolean, stop: () => void) {
  useEffect(() => {
    if (!isStreaming) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // An open dialog uses Esc to close itself.
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) stop();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isStreaming, stop]);
}

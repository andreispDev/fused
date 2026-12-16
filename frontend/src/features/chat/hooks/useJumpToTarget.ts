import { useEffect } from "react";
import type { Message } from "../../../shared/types/api";
import { messageAnchorId, useJumpToMessage } from "../jumpStore";

const FLASH_MS = 2000;

/** Scrolls to the searched message once it is on screen, and flashes it briefly. */
export function useJumpToTarget(messages: Message[]) {
  const { target, clear } = useJumpToMessage();
  const isShown = target !== null && messages.some((message) => message.id === target);

  useEffect(() => {
    if (!isShown || target === null) return;
    // After the list's own "scroll to the newest message" ran.
    const timer = setTimeout(() => {
      const element = document.getElementById(messageAnchorId(target));
      if (element instanceof HTMLDetailsElement) element.open = true; // a folded answer
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      element?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      element?.classList.add("message-flash");
      setTimeout(() => element?.classList.remove("message-flash"), FLASH_MS);
      clear();
    }, 50);
    return () => clearTimeout(timer);
  }, [isShown, target, clear]);
}

import { useCallback, useEffect, useRef } from "react";

const NEAR_BOTTOM_PX = 80;

/** Keep a scroll area pinned to the bottom while content grows, unless the user scrolled up. */
export function useAutoScroll<T extends HTMLElement>(contentVersion: string) {
  const ref = useRef<T>(null);
  const isPinned = useRef(true);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    isPinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (el && isPinned.current) el.scrollTop = el.scrollHeight;
  }, [contentVersion]);

  return { ref, onScroll };
}

import { useCallback, useEffect, useState } from "react";

const COPIED_RESET_MS = 1500;

/** Copy text and remember for a moment that it worked (for a "Copied" label). */
export function useCopyToClipboard() {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(() => setIsCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  const copy = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
  }, []);

  return { isCopied, copy };
}

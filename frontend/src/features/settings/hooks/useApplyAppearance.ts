import { useEffect } from "react";
import type { AppearanceSettings } from "../../../shared/types/api";
import { useSettings } from "./useSettings";

/** Put the reading settings on <html> as data-* attributes; index.css styles from them. */
function applyToRoot(appearance: AppearanceSettings) {
  const root = document.documentElement.dataset;
  root.fontSize = appearance.font_size;
  root.readingFont = appearance.reading_font;
  root.lineSpacing = appearance.line_spacing;
}

/** Keeps the page's font size, font and line spacing in step with Settings → Appearance. */
export function useApplyAppearance() {
  const appearance = useSettings().settings?.appearance;
  useEffect(() => {
    if (appearance) applyToRoot(appearance);
  }, [appearance]);
  return appearance?.grammar_pane ?? "right";
}

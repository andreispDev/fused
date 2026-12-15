/**
 * Light / dark / system choice. Stored in this browser only, because it must apply before the
 * first paint (index.html reads the same key). "system" means "nothing stored".
 */
export type ColorScheme = "system" | "light" | "dark";

export const COLOR_SCHEME_KEY = "color-scheme";

function isPinned(value: string | null): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

/** The saved choice, or "system" if none (or storage is blocked). */
export function readColorScheme(): ColorScheme {
  try {
    const stored = localStorage.getItem(COLOR_SCHEME_KEY);
    return isPinned(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** Point <meta name="color-scheme"> at the choice; CSS maps it to `color-scheme`. */
export function showColorScheme(scheme: ColorScheme) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) meta.content = scheme === "system" ? "light dark" : scheme;
}

/** Apply the choice now and remember it (still applied if storage is blocked). */
export function saveColorScheme(scheme: ColorScheme) {
  showColorScheme(scheme);
  try {
    if (scheme === "system") localStorage.removeItem(COLOR_SCHEME_KEY);
    else localStorage.setItem(COLOR_SCHEME_KEY, scheme);
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
}

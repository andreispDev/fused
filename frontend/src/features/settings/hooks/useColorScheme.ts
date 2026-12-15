import { useCallback, useEffect, useState } from "react";
import {
  COLOR_SCHEME_KEY,
  readColorScheme,
  saveColorScheme,
  showColorScheme,
  type ColorScheme,
} from "../colorScheme";

/** The light/dark/system choice, kept in sync with other open tabs. */
export function useColorScheme() {
  const [scheme, setScheme] = useState<ColorScheme>(readColorScheme);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COLOR_SCHEME_KEY && event.key !== null) return;
      const next = readColorScheme();
      showColorScheme(next);
      setScheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const choose = useCallback((next: ColorScheme) => {
    saveColorScheme(next);
    setScheme(next);
  }, []);

  return { scheme, choose };
}

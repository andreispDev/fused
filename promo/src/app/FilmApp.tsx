// The real Train of Thoughts app (frontend/src), running inside the film on the fake backend.
import { notifyManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { continueRender, delayRender } from "remotion";
import { PortalTarget } from "radix-ui";
import { LockGate } from "@/features/lock";
import { AppShell } from "@/layout/AppShell";
import { freezeClock, installFakeBackend } from "./fakeBackend";

export const APP_W = 1440;
export const APP_H = 900;

/** Page-wide setup, once: fake /api, a fixed clock, and no smooth scrolling (it runs in real time). */
function setUpPage() {
  installFakeBackend();
  freezeClock();
  const realMatch = window.matchMedia.bind(window);
  window.matchMedia = (query: string) => {
    const fixed = (matches: boolean) => ({ matches, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList;
    if (query.includes("prefers-reduced-motion")) return fixed(query.includes("reduce"));
    // The app's window is always APP_W wide. Remotion resizes the page around a capture, and the
    // app would answer by rebuilding its layout, which forgets open tabs and typed text.
    const minRem = /min-width:\s*([\d.]+)rem/.exec(query);
    return minRem ? fixed(APP_W >= Number(minRem[1]) * 16) : realMatch(query);
  };
  // React Query tells components about new data on a later tick by default; the film needs it now.
  notifyManager.setScheduler((callback) => callback());
}
setUpPage();

/** One cache for the whole film: every window shows the same sample data. */
export const filmClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    mutations: { retry: false },
  },
});

/** Waits for the app's fonts before the first frame is drawn. */
function useFonts() {
  const [handle] = useState(() => delayRender("App fonts"));
  useEffect(() => {
    void document.fonts.ready.then(() => continueRender(handle));
  }, [handle]);
}

type Props = {
  theme: "light" | "dark";
  /** "main" is the window the film drives and measures; "second" floats behind in hero shots. */
  role?: "main" | "second";
  /** Drawn over the window, in its own coordinates (highlights, cursor). */
  overlay?: ReactNode;
  style?: CSSProperties;
};

/** The app window at 1440×900: real AppShell, its dialogs kept inside the window. */
export function FilmApp({ theme, role = "main", overlay, style }: Props) {
  useFonts();
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  return (
    <div className="film-app" data-film-window={role} style={{ colorScheme: theme, width: APP_W, height: APP_H, ...style }}>
      <QueryClientProvider client={filmClient}>
        <PortalTarget.Provider value={portal}>
          <LockGate>
            <AppShell />
          </LockGate>
        </PortalTarget.Provider>
      </QueryClientProvider>
      <div ref={setPortal} className="film-portal" />
      {overlay}
    </div>
  );
}

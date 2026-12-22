// Puts the app in the state the timeline asks for, on every frame, and holds the frame until
// the real screens have settled. Then it measures the highlighted parts for the explainers.
import { useEffect, useLayoutEffect, useState } from "react";
import { continueRender, delayRender, useCurrentFrame } from "remotion";
import { useChatDraft } from "@/features/chat/draftStore";
import { useActiveConversation } from "@/features/conversations";
import { conversationKeys } from "@/features/conversations/queryKeys";
import { useDashboardDialog } from "@/features/dashboard/dashboardDialogStore";
import { lockKeys } from "@/features/lock";
import { useSearchDialog } from "@/features/search/searchDialogStore";
import { settingsKeys } from "@/features/settings/queryKeys";
import { useSettingsDialog } from "@/features/settings/settingsDialogStore";
import { useWorkspace } from "@/shared/lib/workspaceStore";
import { live } from "../app/fakeBackend";
import { filmClient } from "../app/FilmApp";
import { dialog, findText, freezeScroll, mainWindow, rectInWindow, thawScroll, type Rect } from "./driver";
import { actionsAt, FPS, HIGHLIGHTS, uiAt, type Highlight, type Ui } from "./timeline";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function setIfChanged<T extends object>(store: { getState: () => T; setState: (p: Partial<T>) => void }, part: Partial<T>) {
  const now = store.getState();
  if (Object.entries(part).some(([k, v]) => !same(now[k as keyof T], v))) store.setState(part);
}

function applyUi(ui: Ui) {
  live.locked = ui.locked;
  live.reminders = ui.reminders;
  live.settings = ui.settings;
  live.details = ui.details;
  const put = (key: readonly unknown[], value: unknown) => {
    if (!same(filmClient.getQueryData(key), value)) filmClient.setQueryData(key, value);
  };
  put(lockKeys.status, { enabled: true, locked: ui.locked });
  put(settingsKeys.settings, ui.settings);
  put(["planner", "due"], ui.reminders);
  Object.entries(ui.details).forEach(([id, d]) => put(conversationKeys.detail(id), d));
  setIfChanged(useWorkspace, { workspace: ui.workspace });
  setIfChanged(useActiveConversation, { activeId: ui.activeId });
  setIfChanged(useChatDraft, { draft: ui.draft });
  setIfChanged(useSettingsDialog, { isOpen: ui.settingsOpen });
  setIfChanged(useSearchDialog, { isOpen: ui.searchOpen });
  setIfChanged(useDashboardDialog, { isOpen: ui.dashboardOpen });
}

function target(h: Highlight): Element | null {
  const win = mainWindow();
  if (!win) return null;
  if (h.selector) return win.querySelector(h.selector);
  let el: Element | null = h.text ? findText(h.text, h.within ? dialog(h.within) : null) : null;
  for (let i = 0; el && i < (h.up ?? 0); i++) el = el.parentElement;
  if (!el || !h.grow) return el;
  return el.closest(h.grow) ?? el;
}

export type Measured = Map<Highlight, Rect>;

/** Runs the app for the current frame; returns where the active highlights are. */
export function useDirector(): Measured {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [measured, setMeasured] = useState<Measured>(new Map());

  useLayoutEffect(() => applyUi(uiAt(t)), [t]);

  useEffect(() => {
    thawScroll();
    const handle = delayRender(`Director, frame ${frame}`, { timeoutInMilliseconds: 60_000 });
    let calm = 0;
    let tries = 0;
    let raf = 0;
    let done = false;
    let last = "";
    const measure = (): Measured => {
      const next: Measured = new Map();
      HIGHLIGHTS.filter((h) => t >= h.from - 0.5 && t < h.to).forEach((h) => {
        const el = target(h);
        const r = el ? rectInWindow(el, !h.grow && !h.selector && !h.up) : null;
        if (r) next.set(h, r);
      });
      return next;
    };
    const key = (m: Measured) => JSON.stringify([...m.values()].map((r) => [r.x, r.y, r.w, r.h].map(Math.round)));
    // Drawing the rings re-renders the app, which can scroll the chat: measure again until nothing moves.
    const finish = (rounds = 0) => {
      if (rounds === 0) freezeScroll();
      const m = measure();
      setMeasured(m);
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          if (rounds < 8 && key(measure()) !== key(m)) return finish(rounds + 1);
          done = true;
          continueRender(handle);
        });
      });
    };
    const tick = () => {
      tries += 1;
      const busy = filmClient.isFetching() + filmClient.isMutating() > 0;
      // The rings must stop moving too: scrolls and late layout can shift a target after the actions settle.
      const rects = JSON.stringify([...measure().values()].map((r) => [r.x, r.y, r.w, r.h].map(Math.round)));
      const still = rects === last;
      last = rects;
      const settled = !busy && actionsAt(t).every((act) => act()) && still;
      calm = settled ? calm + 1 : 0;
      if (calm >= 3 || tries > 240) finish(0);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      thawScroll();
      if (!done) continueRender(handle);
    };
  }, [frame, t]);

  return measured;
}

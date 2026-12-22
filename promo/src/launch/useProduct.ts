// Shows the real app in the state a scene asks for, on every frame: sets its stores and data,
// waits until the screen has settled, then measures the parts that rings and the cursor use.
import { useEffect, useLayoutEffect, useState } from "react";
import { continueRender, delayRender, useCurrentFrame } from "remotion";
import { useChatDraft } from "@/features/chat/draftStore";
import { useActiveConversation } from "@/features/conversations";
import { conversationKeys } from "@/features/conversations/queryKeys";
import { useDashboardDialog } from "@/features/dashboard/dashboardDialogStore";
import { lockKeys } from "@/features/lock/queryKeys";
import { settingsKeys } from "@/features/settings/queryKeys";
import { useWorkspace, type Workspace } from "@/shared/lib/workspaceStore";
import type { ChangeSet, ConversationDetail, SystemStatus, UsageStats } from "@/shared/types/api";
import { live, setExtraRoutes } from "../app/fakeBackend";
import { filmClient } from "../app/FilmApp";
import { SETTINGS } from "../app/fixtures";
import { mainWindow, rectInWindow, type Rect } from "../film/driver";
import { dashboardNow, LAUNCH_ROUTES } from "./data";
import { changesNow, PROJECT } from "./workData";

export type ProductState = {
  workspace?: Workspace;
  activeId?: string | null;
  draft?: string;
  details?: ConversationDetail[];
  /** The code folder's proposed changes. */
  changes?: ChangeSet[];
  locked?: boolean;
  dashboard?: { usage: UsageStats; system: SystemStatus } | null;
};
export type Product = {
  state: ProductState;
  /** Clicks and typing in the app: brings it to this frame's state, one step per call; true when there. */
  act?: () => boolean;
  /** Per-frame styles on the app's own elements (staggered cards, page changes, moving long answers). */
  pose?: (win: HTMLElement) => void;
  /** Parts of the app to measure, by name. */
  targets?: Record<string, (win: HTMLElement) => Element | null | undefined>;
};
export type Rects = Record<string, Rect>;

const SETTINGS_NOW = { ...SETTINGS, grammar: { ...SETTINGS.grammar, delay_ms: 0 } };
const CALM_FRAMES = 3; // nothing loading and nothing moving for this long: safe to capture
const MAX_TRIES = 240;

function put(key: readonly unknown[], value: unknown) {
  if (JSON.stringify(filmClient.getQueryData(key)) !== JSON.stringify(value)) filmClient.setQueryData(key, value);
}

function applyState({ workspace = { kind: "chat" }, activeId = null, draft = "", details = [], changes, locked = false, dashboard = null }: ProductState) {
  live.settings = SETTINGS_NOW;
  live.details = Object.fromEntries(details.map((d) => [d.id, d]));
  put(settingsKeys.settings, SETTINGS_NOW);
  details.forEach((d) => put(conversationKeys.detail(d.id), d));
  live.locked = locked;
  put(lockKeys.status, { enabled: locked, locked });
  if (changes) {
    changesNow.sets = changes;
    put(["workspace", PROJECT.shop, "changes"], changes);
  }
  if (dashboard) {
    Object.assign(dashboardNow, dashboard);
    put(["dashboard", "usage"], dashboard.usage);
    put(["dashboard", "system"], dashboard.system);
  }
  useWorkspace.setState({ workspace });
  useActiveConversation.setState({ activeId });
  useChatDraft.setState({ draft });
  useDashboardDialog.setState({ isOpen: dashboard !== null });
}

/** Rebuilds how the window is painted. When only a transform or an opacity changed, Chrome can
 * paint the old value inside a 3D-moved layer, which shows as a one-frame jump in the video. */
function repaint() {
  const win = mainWindow();
  if (!win) return;
  win.style.display = "none";
  void win.offsetHeight; // applies "none" now
  win.style.display = "";
}

/** The launch data replaces the older film's data while a launch scene is on screen. */
function useLaunchData() {
  useState(() => {
    setExtraRoutes(LAUNCH_ROUTES);
    filmClient.clear();
  });
}

export function useProduct(product: Product): Rects {
  const frame = useCurrentFrame();
  const [rects, setRects] = useState<Rects>({});
  useLaunchData();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => applyState(product.state), [frame]); // the state only depends on the frame

  useEffect(() => {
    const handle = delayRender(`Product, frame ${frame}`, { timeoutInMilliseconds: 60_000 });
    let raf = 0;
    let tries = 0;
    let calm = 0;
    let last = "";
    let done = false;

    const measure = (): Rects => {
      const win = mainWindow();
      const found: Rects = {};
      if (!win) return found;
      product.pose?.(win);
      Object.entries(product.targets ?? {}).forEach(([name, find]) => {
        const el = find(win);
        const rect = el ? rectInWindow(el) : null;
        if (rect && rect.w > 0) found[name] = rect;
      });
      return found;
    };
    const finish = () => {
      const found = measure();
      setRects(found);
      raf = requestAnimationFrame(() => {
        repaint();
        raf = requestAnimationFrame(() => {
          done = true;
          continueRender(handle);
        });
      });
    };
    const tick = () => {
      tries += 1;
      const isThere = product.act?.() ?? true;
      const now = JSON.stringify(measure());
      calm = isThere && filmClient.isFetching() + filmClient.isMutating() === 0 && now === last ? calm + 1 : 0;
      last = now;
      if (calm >= CALM_FRAMES || tries > MAX_TRIES) finish();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (!done) continueRender(handle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame]); // `product` is new on every render, but only the frame changes what it says

  return rects;
}

// Drives the real app like a user would: clicks tabs and menus, types into fields. Every action
// is "make it so": it does nothing when the screen already shows that state, so any frame can be
// drawn on its own (Remotion renders frames out of order and in several tabs at once).

/** The main filmed window (a second window may float behind it in hero shots). */
export const mainWindow = () => document.querySelector<HTMLElement>('[data-film-window="main"]');

/** The smallest visible element in the window whose text matches. */
export function findText(text: string, within?: Element | null, exact = false): HTMLElement | null {
  const root = within ?? mainWindow();
  if (!root) return null;
  let best: HTMLElement | null = null;
  for (const el of root.querySelectorAll<HTMLElement>("*")) {
    if (el.closest("[data-film-overlay]")) continue;
    const own = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const hit = exact ? own === text : own.includes(text);
    if (!hit || el.offsetParent === null) continue;
    if (!best || best.contains(el)) best = el;
  }
  return best;
}

/** A full mouse click (Radix opens menus and tabs on pointer or mouse down, not on click). */
export function press(el: Element) {
  const opts = { bubbles: true, cancelable: true, button: 0, pointerType: "mouse", isPrimary: true } as const;
  el.dispatchEvent(new PointerEvent("pointerdown", opts));
  el.dispatchEvent(new MouseEvent("mousedown", opts));
  el.dispatchEvent(new PointerEvent("pointerup", opts));
  el.dispatchEvent(new MouseEvent("mouseup", opts));
  el.dispatchEvent(new MouseEvent("click", opts));
}

const dialogs = () => [...(mainWindow()?.querySelectorAll<HTMLElement>('[role="dialog"]') ?? [])];

/** The open dialog whose title contains `title` (null if none). */
export function dialog(title: string) {
  return dialogs().find((d) => (d.querySelector("h2")?.textContent ?? "").includes(title)) ?? null;
}

/** Closes every open dialog with Esc. Returns false if it had to act. */
export function closeDialogs(): boolean {
  if (dialogs().length === 0) return true;
  document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  dialogs().forEach((d) => d.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  return false;
}

/** Selects a tab by its label (inside `within`, else the window). */
export function ensureTab(label: string, within?: Element | null): boolean {
  const root = within ?? mainWindow();
  const tab = [...(root?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])].find((t) =>
    (t.textContent ?? "").trim().startsWith(label),
  );
  if (!tab || tab.getAttribute("aria-selected") === "true") return true;
  press(tab);
  return false;
}

/** Puts `value` in a React-controlled input or textarea, as typing would. */
export function ensureValue(field: HTMLInputElement | HTMLTextAreaElement | null, value: string): boolean {
  if (!field || field.value === value) return true;
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  return false;
}

/** Opens a sidebar folder's "⋯" menu and picks an item, unless the dialog is already open. */
export function ensureProjectDialog(folderName: string): boolean {
  if (dialog(`Project: ${folderName}`)) return true;
  closeDialogs();
  const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((m) =>
    (m.textContent ?? "").includes("Project settings"),
  );
  if (item) {
    press(item);
    return false;
  }
  const trigger = mainWindow()?.querySelector(`[aria-label="Options for folder ${folderName}"]`);
  if (trigger) press(trigger);
  return false;
}

/** Scrolls the scroll box that holds `text` so that it sits `offset` px below the box's top. */
export function ensureScrolledTo(text: string, offset: number): boolean {
  const el = findText(text);
  const box = el ? scrollBox(el) : null;
  if (!el || !box) return true;
  const wanted = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - offset;
  // Not past the end: while an answer is still short, the box can't scroll that far yet.
  const target = Math.min(box.scrollHeight - box.clientHeight, Math.max(0, wanted));
  if (Math.abs(box.scrollTop - target) < 1) return true;
  box.scrollTop = target;
  return false;
}

/** The app's scroll areas; film.css makes them overflow: hidden (still scrollable from script). */
const SCROLLERS = ".overflow-y-auto, .overflow-auto";

function scrollBox(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const style = getComputedStyle(p);
    const scrolls = /(auto|scroll)/.test(style.overflowY) || p.matches(SCROLLERS);
    if (scrolls && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

export type Rect = { x: number; y: number; w: number; h: number };

/** Where an element is in the window's own 1440×900 coordinates (camera moves taken out). */
export function rectInWindow(el: Element, tight = false): Rect | null {
  const win = mainWindow();
  const cam = win?.closest<HTMLElement>("[data-film-camera]");
  if (!win || !cam) return null;
  const saved = cam.style.transform;
  cam.style.transform = "none";
  const a = win.getBoundingClientRect();
  // "tight": around the words themselves, not the whole width of their block.
  let b = el.getBoundingClientRect();
  if (tight) {
    const range = document.createRange();
    range.selectNodeContents(el);
    b = range.getBoundingClientRect();
  }
  cam.style.transform = saved;
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
}

/** For the capture: turn each scrolled box's offset into a translate, which Chrome always paints where the DOM says. */
export function freezeScroll() {
  mainWindow()?.querySelectorAll<HTMLElement>(SCROLLERS).forEach((box) => {
    const v = box.scrollTop;
    if (v < 1) return;
    box.dataset.filmScroll = String(v);
    box.scrollTop = 0;
    [...box.children].forEach((c) => ((c as HTMLElement).style.translate = `0 ${-v}px`));
  });
}

/** Undo freezeScroll before the app is driven again. */
export function thawScroll() {
  document.querySelectorAll<HTMLElement>("[data-film-scroll]").forEach((box) => {
    [...box.children].forEach((c) => ((c as HTMLElement).style.translate = ""));
    box.scrollTop = Number(box.dataset.filmScroll);
    delete box.dataset.filmScroll;
  });
}

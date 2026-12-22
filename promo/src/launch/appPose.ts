// Per-frame styles on the app's own elements that more than one scene needs.
import { rise } from "./motion";

/** A page swaps in when its button is pressed on frame `at`, as in the app, and settles upwards.
 * No fade: the old page is already gone, so a fade would show one white frame first. */
export function poseOpening(win: HTMLElement, frame: number, at: number) {
  const page = win.querySelector<HTMLElement>("main section > :last-child");
  if (!page) return;
  const p = rise(frame, at, 14);
  page.style.opacity = "1";
  page.style.translate = `0 ${(1 - p) * 14}px`;
}

/** Items arrive one by one, starting on frame `at`. */
export function poseStagger(items: Iterable<HTMLElement>, frame: number, at: number, gap = 5) {
  [...items].forEach((el, i) => {
    const p = rise(frame, at + i * gap, 20);
    el.style.opacity = String(p);
    el.style.translate = `0 ${(1 - p) * 24}px`;
  });
}

/** Moves the chat up by `by` px (there are no scroll boxes in this video). */
export function poseChatMoved(win: HTMLElement, by: number) {
  const messages = win.querySelector<HTMLElement>("main section .overflow-y-auto")?.firstElementChild as HTMLElement | null | undefined;
  if (!messages) return;
  messages.style.position = "relative";
  messages.style.top = `${-by}px`;
}

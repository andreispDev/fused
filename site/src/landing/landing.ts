// The website's behavior: the track picker, the embedded demo and the Copy buttons.
import { drawTracks } from "./tracks";
import type { ReadyMessage, SceneId, SceneMessage } from "../demo/types";

/** The demo needs room for the app's own three panes; smaller screens open it on its own page. */
const DEMO_FITS = window.matchMedia("(min-width: 48rem)");
const COPIED_MS = 1600;

const HINTS: Record<SceneId, string> = {
  lesson:
    "Press “New chat” and pick a question, or “Explain simpler” under this answer.",
  files:
    "Ask “Is there free parking?” to see what happens when the files don't say.",
  grammar: "Look at the Grammar Checker, then press “Apply all”.",
  today: "Tick a task, or open a project from the list on the left.",
  code: "Press “Fix this”, read the change, then approve it. You can undo it too.",
};

const links = [...document.querySelectorAll<HTMLAnchorElement>("#tracks a")];
const frame = document.querySelector<HTMLIFrameElement>("#demo-frame");
const hint = document.querySelector<HTMLParagraphElement>("#hint");
let current: SceneId = "lesson";
let isReady = false;

function tellDemo() {
  const message: SceneMessage = { type: "fused-demo:show", scene: current };
  if (isReady)
    frame?.contentWindow?.postMessage(message, window.location.origin);
}

function pick(scene: SceneId) {
  current = scene;
  for (const link of links) {
    if (link.dataset.scene === scene) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  if (hint) hint.textContent = HINTS[scene];
  tellDemo();
}

/** Loads the demo where it fits; on a phone the links simply open it. */
function fitDemo() {
  if (!frame) return;
  frame.hidden = !DEMO_FITS.matches;
  if (hint) hint.hidden = frame.hidden;
  if (!frame.hidden && !frame.src) frame.src = "./demo/";
}

function setUpDemo() {
  for (const link of links) {
    link.addEventListener("click", (event) => {
      const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey;
      if (!DEMO_FITS.matches || opensElsewhere) return;
      event.preventDefault();
      pick(link.dataset.scene as SceneId);
    });
  }
  window.addEventListener("message", (event: MessageEvent<ReadyMessage>) => {
    const isDemo =
      event.source === frame?.contentWindow &&
      event.origin === window.location.origin;
    if (!isDemo || event.data?.type !== "fused-demo:ready") return;
    isReady = true;
    if (current !== "lesson") tellDemo();
  });
  DEMO_FITS.addEventListener("change", fitDemo);
  pick(current);
  fitDemo();
}

function setUpCopy() {
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-copy]",
  )) {
    button.addEventListener("click", () => {
      navigator.clipboard.writeText(button.dataset.copy ?? "").then(
        () => showResult(button, "Copied"),
        () => showResult(button, "Select it to copy"),
      );
    });
  }
}

function showResult(button: HTMLButtonElement, text: string) {
  button.textContent = text;
  setTimeout(() => (button.textContent = "Copy"), COPIED_MS);
}

drawTracks(links);
setUpDemo();
setUpCopy();

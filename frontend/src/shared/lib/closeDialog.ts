const MAX_EXIT_MS = 1000;

let canTransitionDisplay: boolean | undefined;

/** True where `display` itself can be transitioned (Chromium, Safari 18); Firefox can't. */
function supportsDisplayTransition(): boolean {
  if (canTransitionDisplay !== undefined) return canTransitionDisplay;
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  canTransitionDisplay = getComputedStyle(probe).display === "block";
  probe.remove();
  return canTransitionDisplay;
}

/** Closes a modal <dialog> after its CSS exit transition, also where top-layer exits can't animate. */
export async function closeDialogAnimated(dialog: HTMLDialogElement): Promise<void> {
  const nativeExit = CSS.supports("overlay", "auto") && supportsDisplayTransition();
  if (!nativeExit) {
    // [data-closing] starts the fade-out while the dialog is still open (see motion.css).
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    await Promise.race([
      Promise.allSettled(animations.map((animation) => animation.finished)),
      new Promise((resolve) => setTimeout(resolve, MAX_EXIT_MS)),
    ]);
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
}

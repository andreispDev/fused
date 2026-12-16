import { useEffect, useState, type RefObject } from "react";
import { cleanTerm, contextAround, type SelectedTerm } from "../selection";

/** Messages that can be explained carry this attribute (MessageBubble). */
const EXPLAINABLE = "[data-explainable]";

function readSelection(container: HTMLElement): SelectedTerm | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const element = node instanceof Element ? node : node.parentElement;
  const message = element?.closest<HTMLElement>(EXPLAINABLE);
  if (!message || !container.contains(message)) return null;
  const term = cleanTerm(selection.toString());
  if (!term) return null;
  const box = range.getBoundingClientRect();
  const context = contextAround(message.innerText, term);
  return { term, context, x: box.left + box.width / 2, y: box.top };
}

/** What the user has highlighted inside `container` (null when nothing is). */
export function useSelectedTerm(container: RefObject<HTMLElement | null>) {
  const [selected, setSelected] = useState<SelectedTerm | null>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    // Read after the pointer or key is released, so a drag isn't read half-way.
    const update = () => setSelected(readSelection(element));
    const clearIfEmpty = () => {
      if (window.getSelection()?.isCollapsed) setSelected(null);
    };
    const clear = () => setSelected(null);
    element.addEventListener("pointerup", update);
    element.addEventListener("keyup", update);
    element.addEventListener("scroll", clear, { passive: true });
    document.addEventListener("selectionchange", clearIfEmpty);
    return () => {
      element.removeEventListener("pointerup", update);
      element.removeEventListener("keyup", update);
      element.removeEventListener("scroll", clear);
      document.removeEventListener("selectionchange", clearIfEmpty);
    };
  }, [container]);

  return { selected, clear: () => setSelected(null) };
}

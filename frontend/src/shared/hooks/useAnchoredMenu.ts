import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

const MENU_GAP_PX = 4;

type Position = { top: number; left: number };

/** Below the button, right-aligned to it; flips above when there's no room below. */
function positionNear(button: HTMLElement, menu: HTMLElement | null): Position {
  const rect = button.getBoundingClientRect();
  const height = menu?.offsetHeight ?? 0;
  const width = menu?.offsetWidth ?? 0;
  const fitsBelow = rect.bottom + MENU_GAP_PX + height <= window.innerHeight;
  const top = fitsBelow ? rect.bottom + MENU_GAP_PX : rect.top - MENU_GAP_PX - height;
  return { top: Math.max(MENU_GAP_PX, top), left: Math.max(MENU_GAP_PX, rect.right - width) };
}

function menuItems(menu: HTMLElement | null): HTMLElement[] {
  return Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
}

/** Open/close, placement and keyboard handling for a button that opens a menu. */
export function useAnchoredMenu() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  // Only keyboard opens move focus into the menu; a pointer open leaves it on the button.
  const [enterOnOpen, setEnterOnOpen] = useState(false);
  const isOpen = position !== null;

  const close = useCallback((refocus = true) => {
    setPosition(null);
    if (refocus) buttonRef.current?.focus();
  }, []);

  const open = (fromKeyboard: boolean) => {
    if (!buttonRef.current) return;
    setEnterOnOpen(fromKeyboard);
    setPosition(positionNear(buttonRef.current, null));
  };

  // A click from Enter/Space has detail 0; a mouse or touch click counts its clicks.
  const onButtonClick = (event: MouseEvent) => (isOpen ? close() : open(event.detail === 0));

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    if (isOpen) menuItems(menuRef.current)[0]?.focus();
    else open(true);
  };

  useMenuPlacement(isOpen, enterOnOpen, buttonRef, menuRef, setPosition);
  useCloseOnOutside(isOpen, buttonRef, menuRef, close);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = menuItems(menuRef.current);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const target = nextIndex(event.key, index, items.length);
    if (target !== null) {
      event.preventDefault();
      items[target]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  // Hover and focus are one item, so the keyboard carries on from where the mouse is.
  const onMenuPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const item = (event.target as HTMLElement).closest<HTMLElement>('[role="menuitem"]');
    if (item && item !== document.activeElement) item.focus();
  };

  return {
    buttonRef,
    menuRef,
    position,
    isOpen,
    close,
    onButtonClick,
    onButtonKeyDown,
    onMenuKeyDown,
    onMenuPointerMove,
  };
}

/** Where arrow keys, Home and End move focus to; null for other keys. */
function nextIndex(key: string, index: number, count: number): number | null {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowUp") return (index - 1 + count) % count;
  return null;
}

/** Once the menu has a size, place it properly; after a keyboard open, focus its first item. */
function useMenuPlacement(
  isOpen: boolean,
  enterOnOpen: boolean,
  buttonRef: React.RefObject<HTMLButtonElement | null>,
  menuRef: React.RefObject<HTMLDivElement | null>,
  setPosition: (position: Position) => void,
) {
  useEffect(() => {
    if (!isOpen || !buttonRef.current) return;
    setPosition(positionNear(buttonRef.current, menuRef.current));
    if (enterOnOpen) menuItems(menuRef.current)[0]?.focus();
  }, [isOpen, enterOnOpen, buttonRef, menuRef, setPosition]);
}

/** A click or focus outside, a scroll or a resize closes the menu (it would float away). */
function useCloseOnOutside(
  isOpen: boolean,
  buttonRef: React.RefObject<HTMLButtonElement | null>,
  menuRef: React.RefObject<HTMLDivElement | null>,
  close: (refocus?: boolean) => void,
) {
  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close(false);
    };
    const onMove = () => close(false);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    window.addEventListener("resize", onMove);
    document.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
      window.removeEventListener("resize", onMove);
      document.removeEventListener("scroll", onMove, true);
    };
  }, [isOpen, buttonRef, menuRef, close]);
}

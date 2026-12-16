import { Sparkles } from "lucide-react";
import { useState, type RefObject } from "react";
import { useSelectedTerm } from "../hooks/useSelectedTerm";
import { ExplainDialog } from "./ExplainDialog";

/** Room needed above a highlight for the button; with less, it goes below. */
const ROOM_ABOVE_PX = 56;
/** Keeps the button's centre this far from the window's sides, so it never wraps or clips. */
const EDGE_PX = 110;

const insideWindow = (x: number) => Math.min(Math.max(x, EDGE_PX), window.innerWidth - EDGE_PX);

type Props = {
  /** The scrolling message list: highlights inside it can be explained. */
  container: RefObject<HTMLElement | null>;
};

/** Highlight a word in a message → an "Explain" button → a window that explains it. */
export function ExplainSelection({ container }: Props) {
  const { selected, clear } = useSelectedTerm(container);
  const [asked, setAsked] = useState<{ term: string; context: string } | null>(null);

  const open = () => {
    if (!selected) return;
    setAsked({ term: selected.term, context: selected.context });
    window.getSelection()?.removeAllRanges();
    clear();
  };
  const isBelow = (selected?.y ?? 0) < ROOM_ABOVE_PX;

  return (
    <>
      {selected && (
        <button
          type="button"
          // Keep the highlight: a mousedown here would otherwise clear the selection first.
          onPointerDown={(event) => event.preventDefault()}
          onClick={open}
          style={{
            left: insideWindow(selected.x),
            top: isBelow ? selected.y + 28 : selected.y - 8,
          }}
          className="explain-pop fixed z-40 flex h-8 whitespace-nowrap -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-full bg-primary px-3 text-[0.8125rem] font-medium text-primary-fg shadow-lg transition-[scale,opacity] hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95"
        >
          <Sparkles className="size-3.5 fill-current" aria-hidden="true" />
          Explain “{selected.term.length > 24 ? `${selected.term.slice(0, 24)}…` : selected.term}”
        </button>
      )}
      <ExplainDialog
        term={asked?.term ?? null}
        context={asked?.context ?? ""}
        onClose={() => setAsked(null)}
      />
    </>
  );
}

import { Sparkles } from "lucide-react";
import { Chip } from "../../../shared/components/Chip";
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
        <Chip
          tone="solid"
          icon={Sparkles}
          // Keep the highlight: a mousedown here would otherwise clear the selection first.
          onPointerDown={(event) => event.preventDefault()}
          onClick={open}
          style={{
            left: insideWindow(selected.x),
            top: isBelow ? selected.y + 28 : selected.y - 8,
          }}
          className="explain-pop fixed z-40 -translate-x-1/2 -translate-y-full whitespace-nowrap shadow-lg"
        >
          Explain “{selected.term.length > 24 ? `${selected.term.slice(0, 24)}…` : selected.term}”
        </Chip>
      )}
      <ExplainDialog
        term={asked?.term ?? null}
        context={asked?.context ?? ""}
        onClose={() => setAsked(null)}
      />
    </>
  );
}

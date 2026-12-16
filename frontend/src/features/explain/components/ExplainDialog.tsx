import { BookOpen } from "lucide-react";
import { Banner } from "../../../shared/components/Banner";
import { Dialog } from "../../../shared/components/Dialog";
import { Markdown } from "../../../shared/components/Markdown";
import { useExplanation } from "../hooks/useExplanation";

type Props = {
  term: string | null;
  context: string;
  onClose: () => void;
};

/** Shimmering lines while the explanation is on its way. */
function Loading() {
  return (
    <div className="flex flex-col gap-2.5 py-1" role="status" aria-label="Explaining">
      {["w-full", "w-11/12", "w-4/5", "w-2/3"].map((width) => (
        <span key={width} className={`skeleton h-3.5 rounded-full ${width}`} />
      ))}
    </div>
  );
}

/** A small window that explains the word or phrase the user highlighted. */
export function ExplainDialog({ term, context, onClose }: Props) {
  const explanation = useExplanation(term, context);

  return (
    <Dialog title="Explain" isOpen={term !== null} onClose={onClose}>
      <p className="mb-4 flex items-center gap-2.5 text-lg font-semibold tracking-tight">
        <BookOpen className="size-5 shrink-0 text-fg-muted" aria-hidden="true" />
        <span className="line-clamp-2">{term}</span>
      </p>
      {explanation.isPending && <Loading />}
      {explanation.isError && <Banner tone="error">{explanation.error.message}</Banner>}
      {explanation.data && (
        <div className="animate-enter">
          <Markdown text={explanation.data} />
        </div>
      )}
    </Dialog>
  );
}

import { cn } from "../../../shared/lib/cn";
import { diffWords } from "../lib/diffWords";

type Props = { before: string; after: string };

const KIND_CLASSES = {
  same: "",
  removed: "rounded bg-danger-soft px-0.5 text-danger line-through decoration-danger/60",
  added: "rounded bg-success-soft px-0.5 text-success",
};

/** The fix as a word diff: removed words struck through in red, added words in green. */
export function DiffText({ before, after }: Props) {
  const parts = diffWords(before, after);
  return (
    <p className="text-[0.9375rem] leading-relaxed">
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 && " "}
          {part.kind === "removed" && <span className="sr-only">removed: </span>}
          {part.kind === "added" && <span className="sr-only">added: </span>}
          <span className={cn(KIND_CLASSES[part.kind])}>{part.text}</span>
        </span>
      ))}
    </p>
  );
}

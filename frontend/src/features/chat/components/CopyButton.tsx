import { Check, Copy } from "lucide-react";
import { useCopyToClipboard } from "../../../shared/hooks/useCopyToClipboard";

type Props = { text: string };

/** Copies an answer's Markdown. */
export function CopyButton({ text }: Props) {
  const { isCopied, copy } = useCopyToClipboard();
  const Icon = isCopied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => void copy(text)}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-[background-color,color,scale] hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
    >
      <Icon
        key={isCopied ? "check" : "copy"}
        className={isCopied ? "size-3.5 animate-enter text-fg" : "size-3.5"}
        aria-hidden="true"
      />
      {isCopied ? "Copied" : "Copy"}
    </button>
  );
}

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
      className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {isCopied ? "Copied" : "Copy"}
    </button>
  );
}

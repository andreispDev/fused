import { useCopyToClipboard } from "../../../shared/hooks/useCopyToClipboard";

type Props = { text: string };

/** Copies an answer's Markdown. */
export function CopyButton({ text }: Props) {
  const { isCopied, copy } = useCopyToClipboard();
  return (
    <button
      type="button"
      onClick={() => void copy(text)}
      className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700"
    >
      {isCopied ? "Copied ✓" : "Copy"}
    </button>
  );
}

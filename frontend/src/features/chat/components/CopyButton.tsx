import { Check, Copy } from "lucide-react";
import { ActionButton } from "../../../shared/components/ActionButton";
import { useCopyToClipboard } from "../../../shared/hooks/useCopyToClipboard";

type Props = { text: string };

/** Copies an answer's Markdown. */
export function CopyButton({ text }: Props) {
  const { isCopied, copy } = useCopyToClipboard();
  return (
    <ActionButton
      icon={isCopied ? Check : Copy}
      label={isCopied ? "Copied" : "Copy"}
      highlight={isCopied}
      onClick={() => void copy(text)}
    />
  );
}

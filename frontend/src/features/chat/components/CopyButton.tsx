import { Check, Copy } from "lucide-react";
import { ActionButton } from "../../../shared/components/ActionButton";
import { useCopyToClipboard } from "../../../shared/hooks/useCopyToClipboard";
import { withoutPageTags } from "../../../shared/lib/pageTags";

type Props = { text: string };

/** Copies an answer's Markdown (without page tags). */
export function CopyButton({ text }: Props) {
  const { isCopied, copy } = useCopyToClipboard();
  return (
    <ActionButton
      icon={isCopied ? Check : Copy}
      label={isCopied ? "Copied" : "Copy"}
      highlight={isCopied}
      onClick={() => void copy(withoutPageTags(text))}
    />
  );
}

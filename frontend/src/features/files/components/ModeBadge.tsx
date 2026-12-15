import { FileText, MessagesSquare } from "lucide-react";
import { useActiveFile } from "../hooks/useActiveFile";

/** Which mode the chat is in: General, or answering from a file. */
export function ModeBadge() {
  const { file } = useActiveFile();
  const Icon = file ? FileText : MessagesSquare;
  const label = file ? file.original_name : "General";
  return (
    <span
      title={file ? "Document mode: answers will come from this file" : "General mode"}
      className="inline-flex h-7 max-w-56 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs text-fg-muted"
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}

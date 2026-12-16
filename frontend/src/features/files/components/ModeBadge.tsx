import { FileText, MessagesSquare } from "lucide-react";
import { cn } from "../../../shared/lib/cn";
import { useActiveFile } from "../hooks/useActiveFile";

/** Which mode the chat is in: General, or answering from a file. */
export function ModeBadge() {
  const { file } = useActiveFile();
  const Icon = file ? FileText : MessagesSquare;
  const label = file ? file.original_name : "General";
  return (
    <span
      key={file ? "document" : "general"}
      title={file ? "Document mode: answers will come from this file" : "General mode"}
      className={cn(
        "inline-flex h-7 max-w-56 animate-fade items-center gap-1.5 rounded-full border px-2.5 text-xs",
        file ? "border-info/30 bg-info-soft text-info" : "border-border text-fg-muted",
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}

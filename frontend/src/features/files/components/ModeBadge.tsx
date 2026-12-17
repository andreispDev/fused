import { FileText, Files, MessagesSquare } from "lucide-react";
import { cn } from "../../../shared/lib/cn";
import { useChatFiles } from "../hooks/useChatFiles";

/** Which mode the chat is in: General, or answering from its file(s). */
export function ModeBadge() {
  const { files } = useChatFiles();
  const count = files.length;
  const Icon = count === 0 ? MessagesSquare : count === 1 ? FileText : Files;
  const label = count === 0 ? "General" : count === 1 ? files[0]?.original_name : `${count} files`;
  return (
    <span
      key={count === 0 ? "general" : "document"}
      title={count ? "Document mode: answers come only from the chat's files" : "General mode"}
      className={cn(
        "inline-flex h-7 max-w-56 animate-fade items-center gap-1.5 rounded-full border px-2.5 text-xs",
        count ? "border-info/30 bg-info-soft text-info" : "border-border text-fg-muted",
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}

import { CircleAlert, FileText, LoaderCircle, Trash2, X } from "lucide-react";
import { IconButton } from "../../../shared/components/IconButton";
import { Menu, type MenuItem } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import type { FileInfo } from "../../../shared/types/api";
import { isFinished } from "../fileStatus";

type Props = {
  name: string;
  file: FileInfo | null; // null while the upload itself is still running
  onRemove?: () => void;
  /** Jobs for this one file (shown in a menu with Remove), when the chat has several files. */
  actions?: MenuItem[];
};

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function statusText(file: FileInfo | null): string {
  if (!file) return "Uploading…";
  if (file.status === "ready") {
    return `${plural(file.page_count, "page")} · ${plural(file.chunk_count, "chunk")}`;
  }
  if (file.status === "error") return file.error_msg ?? "Couldn't read this file.";
  if (file.status === "uploaded") return "Waiting…"; // files are read one at a time
  return file.status === "indexing" ? "Indexing…" : "Reading…";
}

/** One file of the chat: name, reading status (with a spinner) and a remove button or menu. */
export function FileChip({ name, file, onRemove, actions }: Props) {
  const isError = file?.status === "error";
  const isBusy = !isFinished(file?.status);
  const Icon = isError ? CircleAlert : isBusy ? LoaderCircle : FileText;

  return (
    <div
      role="status"
      className={cn(
        "flex max-w-full animate-enter items-center gap-3 rounded-xl border px-3 py-2 transition-colors",
        isError ? "border-danger/40 bg-danger-soft" : "border-border bg-surface",
      )}
    >
      <Icon
        className={cn(
          "size-5 shrink-0",
          isError ? "text-danger" : "text-fg-muted",
          isBusy && "animate-spin",
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={name}>
          {name}
        </p>
        <p className={cn("text-xs", isError ? "text-danger" : "text-fg-subtle")}>
          {statusText(file)}
        </p>
      </div>
      {onRemove && actions ? (
        <Menu
          label={`Options for ${name}`}
          items={[
            ...actions,
            { label: "Remove", icon: Trash2, onSelect: onRemove, tone: "danger" as const },
          ]}
        />
      ) : (
        onRemove && <IconButton icon={X} label={`Remove ${name}`} size="sm" onClick={onRemove} />
      )}
    </div>
  );
}

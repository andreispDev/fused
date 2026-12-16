import { CircleAlert, FileText, LoaderCircle, X } from "lucide-react";
import { IconButton } from "../../../shared/components/IconButton";
import { cn } from "../../../shared/lib/cn";
import type { FileInfo } from "../../../shared/types/api";
import { isFinished } from "../fileStatus";

type Props = {
  name: string;
  file: FileInfo | null; // null while the upload itself is still running
  onRemove?: () => void;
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
  return file.status === "indexing" ? "Indexing…" : "Reading…";
}

/** The attached file: name, indexing status (with a spinner) and a remove button. */
export function FileChip({ name, file, onRemove }: Props) {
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
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-lg",
          isError ? "bg-danger/10 text-danger" : "bg-muted text-fg-muted",
        )}
      >
        <Icon className={cn("size-4", isBusy && "animate-spin")} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={name}>
          {name}
        </p>
        <p className={cn("text-xs", isError ? "text-danger" : "text-fg-subtle")}>
          {statusText(file)}
        </p>
      </div>
      {onRemove && <IconButton icon={X} label={`Remove ${name}`} size="sm" onClick={onRemove} />}
    </div>
  );
}

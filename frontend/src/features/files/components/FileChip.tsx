import { CircleAlert, FileText, Loader2, X } from "lucide-react";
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
  const Icon = isError ? CircleAlert : isBusy ? Loader2 : FileText;

  return (
    <div
      role="status"
      className={cn(
        "flex max-w-full items-center gap-3 rounded-xl border px-3 py-2",
        isError ? "border-danger/40 bg-danger-soft" : "border-border bg-surface",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0",
          isBusy && "animate-spin",
          isError ? "text-danger" : "text-fg-muted",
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
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          title="Remove the file (back to General mode)"
          className="rounded-md p-1 text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

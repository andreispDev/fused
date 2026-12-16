import { FileUp } from "lucide-react";
import type { ReactNode } from "react";
import { useFileDrag } from "../hooks/useFileDrag";

type Props = { onFile: (file: File) => void; children: ReactNode };

/** Drop a file anywhere on the chat window to attach it. */
export function FileDropzone({ onFile, children }: Props) {
  const { isDragging, handlers } = useFileDrag(onFile);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" {...handlers}>
      {children}
      {isDragging && (
        <div className="pointer-events-none absolute inset-3 z-10 flex animate-fade flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border-strong bg-bg/90 text-center backdrop-blur-sm">
          <span className="mb-1 grid size-11 animate-enter place-items-center rounded-xl bg-muted">
            <FileUp className="size-5 text-fg-muted" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">Drop the file to read it</p>
          <p className="text-xs text-fg-subtle">
            PDF, Word, PowerPoint, Excel, CSV, pictures, code or text
          </p>
        </div>
      )}
    </div>
  );
}

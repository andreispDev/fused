import { FileUp } from "lucide-react";
import type { ReactNode } from "react";
import type { DroppedFiles } from "../droppedFiles";
import { useFileDrag } from "../hooks/useFileDrag";

type Props = { onFiles: (dropped: DroppedFiles) => void; children: ReactNode };

/** Drop files or a folder anywhere on the chat window to add them. */
export function FileDropzone({ onFiles, children }: Props) {
  const { isDragging, handlers } = useFileDrag(onFiles);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" {...handlers}>
      {children}
      {isDragging && (
        <div className="pointer-events-none absolute inset-3 z-10 flex animate-fade flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong bg-bg/90 text-center backdrop-blur-sm">
          <FileUp className="mb-1 size-7 animate-enter text-fg-muted" aria-hidden="true" />
          <p className="text-sm font-medium">Drop files or a folder to read them</p>
          <p className="text-xs text-fg-subtle">
            PDF, Word, PowerPoint, Excel, CSV, pictures, code or text
          </p>
        </div>
      )}
    </div>
  );
}

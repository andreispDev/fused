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
        <div className="pointer-events-none absolute inset-3 z-10 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border-strong bg-bg/90 text-center">
          <FileUp className="size-6 text-fg-muted" aria-hidden="true" />
          <p className="text-sm font-medium">Drop the file to read it</p>
          <p className="text-xs text-fg-subtle">PDF, Word, text, Markdown, CSV or Excel</p>
        </div>
      )}
    </div>
  );
}

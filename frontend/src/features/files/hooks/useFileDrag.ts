import { useRef, useState, type DragEvent } from "react";

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files");
}

/** Drag-and-drop state. Counts enter/leave because they also fire for child elements. */
export function useFileDrag(onFile: (file: File) => void) {
  const depth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handlers = {
    onDragEnter: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth.current += 1;
      setIsDragging(true);
    },
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setIsDragging(false);
    },
    onDragOver: (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault(); // allow the drop
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      depth.current = 0;
      setIsDragging(false);
      const file = event.dataTransfer.files[0];
      if (file) onFile(file);
    },
  };
  return { isDragging, handlers };
}
